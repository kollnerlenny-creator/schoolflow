import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { jsPDF } from 'jspdf';
import {
    A4_PAGE_WIDTH,
    A4_PAGE_HEIGHT,
    HEFTER_PEN_COLORS,
    generateHefterId,
    getPerfectInkPath,
    getShapeSvgPath,
    getPaperLineMetrics,
    computePdfPageMmSize,
    normalizeImageCropFractions,
    resolveTextBoxFontMeta,
} from './hefter-engine.js';

try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
} catch (_) {}

function resolvePrintInkHex(colorId, explicitColor = '', paperTheme = 'classic') {
    const found = HEFTER_PEN_COLORS.find((c) => c.id === colorId);
    if (found) return paperTheme === 'dark' ? found.dark : found.light;
    if (explicitColor && /^#[0-9a-f]{3,8}$/i.test(explicitColor)) {
        if (paperTheme !== 'dark' && explicitColor.toLowerCase() === '#f5efe6') return '#1f1b16';
        return explicitColor;
    }
    return paperTheme === 'dark' ? '#f3efe8' : '#1f1b16';
}

function hexToRgb(hex = '#1f1b16') {
    const clean = String(hex || '#1f1b16').replace('#', '').trim();
    const full = clean.length === 3
        ? clean.split('').map((c) => c + c).join('')
        : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    if (!Number.isFinite(num)) return [31, 27, 22];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export async function inspectPdfFile(file) {
    if (!file) throw new Error('Keine PDF-Datei ausgewählt.');
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
    const pdfDoc = await loadingTask.promise;
    try {
        const meta = await pdfDoc.getMetadata().catch(() => null);
        const rawTitle = meta?.info?.Title ? String(meta.info.Title).trim() : '';
        return {
            numPages: pdfDoc.numPages || 1,
            title: rawTitle,
            fileName: String(file.name || 'Dokument.pdf'),
            bytes,
        };
    } finally {
        await pdfDoc.destroy().catch(() => {});
    }
}

function canvasToBlobAsync(canvas, mimeType = 'image/jpeg', quality = 0.87) {
    return new Promise((resolve) => {
        try {
            if (typeof canvas.toBlob === 'function') {
                canvas.toBlob((b) => resolve(b || null), mimeType, quality);
                return;
            }
        } catch (_) {}
        resolve(null);
    });
}

export async function renderSinglePdfPageToAsset({
    bytes,
    pdfDoc = null,
    pageNumber = 1,
    fileName = 'Dokument.pdf',
    maxTargetPx = 1480,
    outputFormat = 'both', // 'both' | 'blob' | 'dataUrl'
} = {}) {
    let ownedDoc = null;
    const doc = pdfDoc || (bytes ? (ownedDoc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise) : null);
    if (!doc) throw new Error('Keine gültigen PDF-Daten vorhanden.');
    try {
        const page = await doc.getPage(pageNumber);
        const baseViewport = page.getViewport({ scale: 1 });
        const baseW = Math.max(100, baseViewport.width || 595);
        const baseH = Math.max(100, baseViewport.height || 842);
        const scale = Math.max(1.2, Math.min(3.0, maxTargetPx / Math.max(baseW, baseH)));
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(100, Math.round(viewport.width));
        canvas.height = Math.max(100, Math.round(viewport.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas-Kontext für PDF-Seite nicht verfügbar.');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport }).promise;
        const blob = outputFormat === 'dataUrl' ? null : await canvasToBlobAsync(canvas, 'image/jpeg', 0.87);
        const dataUrl = (outputFormat === 'blob' && blob) ? '' : canvas.toDataURL('image/jpeg', 0.87);

        const logicalWidth = A4_PAGE_WIDTH;
        const logicalHeight = Math.max(420, Math.round(A4_PAGE_WIDTH * (baseH / baseW)));
        page.cleanup?.();

        return {
            assetId: generateHefterId('pdfp'),
            blob,
            dataUrl,
            pdfPageNumber: pageNumber,
            pdfSourceName: fileName,
            width: logicalWidth,
            height: logicalHeight,
        };
    } finally {
        if (ownedDoc) {
            await ownedDoc.destroy().catch(() => {});
        }
    }
}

export async function renderPdfPagesToAssets({
    bytes,
    fileName = 'Dokument.pdf',
    pageNumbers = [],
    maxTargetPx = 1480,
    outputFormat = 'both',
    onProgress = null,
} = {}) {
    if (!bytes || !bytes.length) throw new Error('Keine gültigen PDF-Daten vorhanden.');
    const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
    const pdfDoc = await loadingTask.promise;
    try {
        const totalInPdf = pdfDoc.numPages || 1;
        const targets = Array.isArray(pageNumbers) && pageNumbers.length > 0
            ? pageNumbers.filter((n) => n >= 1 && n <= totalInPdf)
            : Array.from({ length: totalInPdf }, (_, i) => i + 1);

        const rendered = [];
        for (let i = 0; i < targets.length; i++) {
            const pageNum = targets[i];
            if (typeof onProgress === 'function') {
                onProgress({ current: i + 1, total: targets.length, pageNum });
            }
            const item = await renderSinglePdfPageToAsset({
                pdfDoc,
                pageNumber: pageNum,
                fileName,
                maxTargetPx,
                outputFormat,
            });
            rendered.push(item);
        }
        return rendered;
    } finally {
        await pdfDoc.destroy().catch(() => {});
    }
}

export async function rotateImageDataUrl90(dataUrl) {
    if (!dataUrl) throw new Error('Kein Bild zum Drehen vorhanden.');
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const bmp = await createImageBitmap(blob);
    try {
        const canvas = document.createElement('canvas');
        canvas.width = bmp.height;
        canvas.height = bmp.width;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas-Kontext nicht verfügbar.');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
        return {
            dataUrl: canvas.toDataURL('image/jpeg', 0.87),
            width: canvas.width,
            height: canvas.height,
        };
    } finally {
        bmp.close?.();
    }
}

function drawVectorPaperTemplate(pdf, templateId, widthMm, heightMm, logicalW = A4_PAGE_WIDTH, paperTheme = 'classic') {
    const tpl = templateId || 'lined';
    if (tpl === 'blank') return;

    const isDark = paperTheme === 'dark';
    const pxToMm = widthMm / Math.max(100, logicalW);
    const lineRgb = isDark ? [62, 68, 74] : [218, 210, 198];
    const strongRgb = isDark ? [245, 150, 20] : [232, 174, 150];
    const minorRgb = isDark ? [48, 54, 60] : [232, 226, 218];
    const majorRgb = isDark ? [74, 82, 90] : [206, 196, 184];
    const dotRgb = isDark ? [108, 114, 120] : [196, 188, 176];
    pdf.setDrawColor(lineRgb[0], lineRgb[1], lineRgb[2]);
    pdf.setLineWidth(0.2);

    if (tpl === 'lined') {
        const startY = (56 + 35.5) * pxToMm;
        const stepMm = 36 * pxToMm;
        for (let y = startY; y < heightMm - 6; y += stepMm) {
            pdf.line(0, y, widthMm, y);
        }
        pdf.setDrawColor(strongRgb[0], strongRgb[1], strongRgb[2]);
        pdf.setLineWidth(0.32);
        pdf.line(119 * pxToMm, 0, 119 * pxToMm, heightMm);
        return;
    }

    if (tpl === 'grid') {
        const stepMm = 28 * pxToMm;
        for (let x = stepMm; x < widthMm; x += stepMm) {
            pdf.line(x, 0, x, heightMm);
        }
        for (let y = stepMm; y < heightMm; y += stepMm) {
            pdf.line(0, y, widthMm, y);
        }
        return;
    }

    if (tpl === 'dotted') {
        const stepMm = 24 * pxToMm;
        const offsetMm = 12 * pxToMm;
        pdf.setFillColor(dotRgb[0], dotRgb[1], dotRgb[2]);
        for (let x = offsetMm; x < widthMm - 2; x += stepMm) {
            for (let y = offsetMm; y < heightMm - 2; y += stepMm) {
                pdf.circle(x, y, 0.24, 'F');
            }
        }
        return;
    }

    if (tpl === 'millimeter') {
        const minorMm = 10 * pxToMm;
        const majorMm = 50 * pxToMm;
        pdf.setDrawColor(minorRgb[0], minorRgb[1], minorRgb[2]);
        pdf.setLineWidth(0.12);
        for (let x = minorMm; x < widthMm; x += minorMm) pdf.line(x, 0, x, heightMm);
        for (let y = minorMm; y < heightMm; y += minorMm) pdf.line(0, y, widthMm, y);
        pdf.setDrawColor(majorRgb[0], majorRgb[1], majorRgb[2]);
        pdf.setLineWidth(0.24);
        for (let x = majorMm; x < widthMm; x += majorMm) pdf.line(x, 0, x, heightMm);
        for (let y = majorMm; y < heightMm; y += majorMm) pdf.line(0, y, widthMm, y);
        return;
    }

    if (tpl === 'music') {
        const staveGapMm = 11.5 * pxToMm;
        const systemStepMm = 120 * pxToMm;
        const marginMm = 48 * pxToMm;
        pdf.setDrawColor(isDark ? 92 : 186, isDark ? 98 : 178, isDark ? 104 : 166);
        pdf.setLineWidth(0.22);
        for (let topY = 72 * pxToMm; topY < heightMm - 24; topY += systemStepMm) {
            for (let l = 0; l < 5; l++) {
                const ly = topY + l * staveGapMm;
                if (ly < heightMm - 8) pdf.line(marginMm, ly, widthMm - marginMm, ly);
            }
        }
        return;
    }

    if (tpl === 'flashcards') {
        const marginMm = 48 * pxToMm;
        const gapMm = 28 * pxToMm;
        const cardW = (widthMm - marginMm * 2 - gapMm) / 2;
        const rows = 4;
        const cardH = (heightMm - marginMm * 2 - gapMm * (rows - 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < 2; c++) {
                const cx = marginMm + c * (cardW + gapMm);
                const cy = marginMm + r * (cardH + gapMm);
                pdf.setDrawColor(dotRgb[0], dotRgb[1], dotRgb[2]);
                pdf.setLineWidth(0.28);
                pdf.roundedRect(cx, cy, cardW, cardH, 2, 2, 'S');
                pdf.setDrawColor(strongRgb[0], strongRgb[1], strongRgb[2]);
                pdf.setLineWidth(0.25);
                pdf.line(cx + 3, cy + cardH * 0.32, cx + cardW - 3, cy + cardH * 0.32);
            }
        }
        return;
    }

    if (tpl === 'cornell') {
        const startY = (56 + 35.5) * pxToMm;
        const stepMm = 36 * pxToMm;
        const cueX = 279 * pxToMm;
        const summaryY = Math.min(heightMm - 28, 1199 * pxToMm);
        pdf.setDrawColor(lineRgb[0], lineRgb[1], lineRgb[2]);
        for (let y = startY; y < heightMm - 6; y += stepMm) {
            pdf.line(0, y, widthMm, y);
        }
        pdf.setDrawColor(strongRgb[0], strongRgb[1], strongRgb[2]);
        pdf.setLineWidth(0.35);
        pdf.line(cueX, 0, cueX, heightMm);
        pdf.line(0, summaryY, widthMm, summaryY);
    }
}

async function renderCroppedRotatedImageDataUrl(dataUrl, crop = {}, rotationDeg = 0, { cropUnit = 'auto' } = {}) {
    if (!dataUrl) return '';
    const rot = ((Number(rotationDeg) || 0) % 360 + 360) % 360;
    const norm = normalizeImageCropFractions(crop, { unit: cropUnit });
    const cTop = norm.top;
    const cRight = norm.right;
    const cBottom = norm.bottom;
    const cLeft = norm.left;
    if (rot === 0 && cTop === 0 && cRight === 0 && cBottom === 0 && cLeft === 0) {
        return dataUrl;
    }
    try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const bmp = await createImageBitmap(blob);
        try {
            const sx = Math.round(bmp.width * cLeft);
            const sy = Math.round(bmp.height * cTop);
            const sw = Math.max(12, Math.round(bmp.width * (1 - cLeft - cRight)));
            const sh = Math.max(12, Math.round(bmp.height * (1 - cTop - cBottom)));
            const swap = rot === 90 || rot === 270;
            const canvas = document.createElement('canvas');
            canvas.width = swap ? sh : sw;
            canvas.height = swap ? sw : sh;
            const ctx = canvas.getContext('2d');
            if (!ctx) return dataUrl;
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((rot * Math.PI) / 180);
            ctx.drawImage(bmp, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
            return canvas.toDataURL('image/png');
        } finally {
            bmp.close?.();
        }
    } catch (_) {
        return dataUrl;
    }
}

function renderStrokesAndShapesToPng(strokes = [], shapes = [], logicalW, logicalH, { toolFilter = 'pen', paperTheme = 'classic' } = {}) {
    const filteredStrokes = (Array.isArray(strokes) ? strokes : []).filter((st) => {
        if (!st || !Array.isArray(st.points) || st.points.length === 0) return false;
        return toolFilter === 'highlighter' ? st.tool === 'highlighter' : st.tool !== 'highlighter';
    });
    const hasShapes = toolFilter === 'pen' && Array.isArray(shapes) && shapes.length > 0;
    if (filteredStrokes.length === 0 && !hasShapes) return '';

    const pixelScale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(logicalW * pixelScale);
    canvas.height = Math.round(logicalH * pixelScale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.scale(pixelScale, pixelScale);

    if (hasShapes) {
        for (const sh of shapes) {
            const d = getShapeSvgPath(sh);
            if (!d) continue;
            const p2d = new Path2D(d);
            const hex = resolvePrintInkHex(sh.colorId, sh.color, paperTheme);
            if ((sh.fillEnabled || sh.fill) && sh.kind !== 'line' && sh.kind !== 'arrow') {
                ctx.save();
                ctx.globalAlpha = 0.14;
                ctx.fillStyle = hex;
                ctx.fill(p2d);
                ctx.restore();
            }
            ctx.globalAlpha = 1;
            ctx.strokeStyle = hex;
            ctx.lineWidth = Math.max(1.5, Number(sh.width) || 3.5);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke(p2d);
        }
    }

    for (const st of filteredStrokes) {
        const pathData = st.pathData || getPerfectInkPath(st.points, {
            tool: st.tool === 'highlighter' ? 'highlighter' : 'pen',
            penStyle: st.penStyle || 'fountain',
            strokePattern: st.strokePattern || 'solid',
            size: Number(st.width) || (st.tool === 'highlighter' ? 24 : 4.4),
            simulatePressure: Boolean(st.simulatePressure),
        });
        if (!pathData) continue;
        const p2d = new Path2D(pathData);
        if (st.tool === 'highlighter') {
            ctx.globalAlpha = 0.34;
            ctx.fillStyle = st.color || '#facc15';
        } else {
            ctx.globalAlpha = 1;
            ctx.fillStyle = resolvePrintInkHex(st.colorId, st.color, paperTheme);
        }
        ctx.fill(p2d);
    }
    return canvas.toDataURL('image/png');
}

function drawStickersToPdf(pdf, stickers = [], logicalW, widthMm) {
    if (!Array.isArray(stickers) || stickers.length === 0) return;
    const pxToMm = widthMm / logicalW;
    for (const stk of stickers) {
        if (!stk) continue;
        const xMm = (Number(stk.x) || 60) * pxToMm;
        const yMm = (Number(stk.y) || 60) * pxToMm;
        const wMm = Math.max(12, (Number(stk.w) || 180) * pxToMm);
        const hMm = Math.max(12, (Number(stk.h) || 120) * pxToMm);
        const pid = stk.presetId || 'sticky-note';

        if (pid === 'sticky-note') {
            pdf.setFillColor(254, 240, 138);
            pdf.setDrawColor(217, 175, 42);
            pdf.setLineWidth(0.35);
            pdf.roundedRect(xMm, yMm, wMm, hMm, 2, 2, 'FD');
            if (stk.text) {
                pdf.setFont('helvetica', 'bold');
                pdf.setFontSize(10);
                pdf.setTextColor(66, 48, 8);
                pdf.text(pdf.splitTextToSize(String(stk.text), Math.max(10, wMm - 6)), xMm + 3, yMm + 6.5);
            }
        } else if (pid === 'callout-important') {
            pdf.setFillColor(235, 246, 240);
            pdf.setDrawColor(45, 105, 76);
            pdf.setLineWidth(0.5);
            pdf.roundedRect(xMm, yMm, wMm, hMm, 2.2, 2.2, 'FD');
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(10.5);
            pdf.setTextColor(31, 79, 56);
            if (stk.text) {
                pdf.text(pdf.splitTextToSize(String(stk.text), Math.max(10, wMm - 6)), xMm + 3.5, yMm + 7);
            }
        } else if (pid === 'coord-axes') {
            const cx = xMm + wMm / 2;
            const cy = yMm + hMm / 2;
            pdf.setDrawColor(31, 27, 22);
            pdf.setLineWidth(0.35);
            pdf.line(xMm + 2, cy, xMm + wMm - 2, cy);
            pdf.line(cx, yMm + 2, cx, yMm + hMm - 2);
            for (let t = 1; t <= 4; t++) {
                const offX = (wMm * 0.42 * t) / 4;
                const offY = (hMm * 0.42 * t) / 4;
                pdf.line(cx + offX, cy - 1.2, cx + offX, cy + 1.2);
                pdf.line(cx - offX, cy - 1.2, cx - offX, cy + 1.2);
                pdf.line(cx - 1.2, cy + offY, cx + 1.2, cy + offY);
                pdf.line(cx - 1.2, cy - offY, cx + 1.2, cy - offY);
            }
        } else if (pid === 'number-line') {
            const cy = yMm + hMm * 0.55;
            pdf.setDrawColor(31, 27, 22);
            pdf.setLineWidth(0.4);
            pdf.line(xMm + 3, cy, xMm + wMm - 3, cy);
            const steps = 8;
            for (let i = 0; i <= steps; i++) {
                const tx = xMm + 5 + ((wMm - 10) * i) / steps;
                pdf.line(tx, cy - 2, tx, cy + 2);
            }
        } else {
            const [r, g, b] = hexToRgb(stk.color || '#2d694c');
            const cx = xMm + wMm / 2;
            const cy = yMm + hMm / 2;
            const rad = Math.min(wMm, hMm) * 0.42;
            pdf.setFillColor(r, g, b);
            pdf.circle(cx, cy, rad, 'F');
            const txt = String(stk.text || '✓').trim();
            if (txt === '✓' || txt === '✔') {
                pdf.setDrawColor(255, 255, 255);
                pdf.setLineWidth(Math.max(0.8, rad * 0.16));
                pdf.line(cx - rad * 0.38, cy + rad * 0.02, cx - rad * 0.1, cy + rad * 0.32);
                pdf.line(cx - rad * 0.1, cy + rad * 0.32, cx + rad * 0.42, cy - rad * 0.28);
            } else if (!hasNonWinAnsiChars(txt)) {
                pdf.setFont('helvetica', 'bold');
                pdf.setFontSize(Math.max(10, Math.min(20, hMm * 1.4)));
                pdf.setTextColor(255, 255, 255);
                pdf.text(txt, cx, cy + 2.2, { align: 'center' });
            } else {
                const stampCanvas = renderUnicodeLinesToPng({
                    lines: [txt],
                    boxWLogical: 120,
                    fontPx: 68,
                    lineStepLogical: 80,
                    fontCss: 'sans-serif',
                    bold: true,
                    colorHex: '#ffffff',
                    baselineOffsetPx: 62,
                });
                if (stampCanvas?.dataUrl) {
                    pdf.addImage(stampCanvas.dataUrl, 'PNG', cx - rad * 0.72, cy - rad * 0.56, rad * 1.44, rad * 1.12);
                }
            }
        }
    }
}

function drawTapesToPdf(pdf, tapes = [], logicalW, widthMm) {
    if (!Array.isArray(tapes) || tapes.length === 0) return;
    const pxToMm = widthMm / logicalW;
    for (const tp of tapes) {
        if (!tp || tp.revealed) continue;
        const xMm = (Number(tp.x) || 0) * pxToMm;
        const yMm = (Number(tp.y) || 0) * pxToMm;
        const wMm = Math.max(8, (Number(tp.w) || 140) * pxToMm);
        const hMm = Math.max(4, (Number(tp.h) || 34) * pxToMm);
        const [r, g, b] = hexToRgb(tp.color || '#e8a317');
        pdf.setFillColor(r, g, b);
        pdf.setDrawColor(r, g, b);
        pdf.roundedRect(xMm, yMm, wMm, hMm, 1.2, 1.2, 'FD');
    }
}

const WINANSI_EXTRA = new Set([
    0x20AC, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160,
    0x2039, 0x0152, 0x017D, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014,
    0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0x017E, 0x0178,
]);

export function hasNonWinAnsiChars(str = '') {
    const s = String(str || '');
    for (const ch of s) {
        const cp = ch.codePointAt(0);
        if (cp === 0x09 || cp === 0x0A || cp === 0x0D) continue;
        if (cp >= 0x20 && cp <= 0x7E) continue;
        if (cp >= 0xA0 && cp <= 0xFF) continue;
        if (WINANSI_EXTRA.has(cp)) continue;
        return true;
    }
    return false;
}

function renderUnicodeLinesToPng({
    lines = [],
    boxWLogical = 340,
    fontPx = 22,
    lineStepLogical = 28,
    fontCss = 'sans-serif',
    bold = false,
    italic = false,
    colorHex = '#1f1b16',
    baselineOffsetPx = null,
} = {}) {
    if (typeof document === 'undefined' || !Array.isArray(lines) || lines.length === 0) return null;
    const scale = 2.4;
    const padY = 6;
    const canvasW = Math.max(48, Math.round(boxWLogical * scale));
    const totalHLogical = Math.max(lineStepLogical + 10, lines.length * lineStepLogical + padY * 2);
    const canvasH = Math.max(32, Math.round(totalHLogical * scale));
    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(scale, scale);
    ctx.fillStyle = colorHex;
    ctx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${fontPx}px ${fontCss}`;
    ctx.textBaseline = 'alphabetic';

    const firstBaseline = Number.isFinite(baselineOffsetPx) ? baselineOffsetPx : (fontPx * 0.92 + 4);
    for (let i = 0; i < lines.length; i++) {
        ctx.fillText(String(lines[i] || ''), 4, firstBaseline + i * lineStepLogical);
    }
    return {
        dataUrl: canvas.toDataURL('image/png'),
        wLogical: boxWLogical,
        hLogical: totalHLogical,
    };
}

function wrapUnicodeParagraphs(rawText = '', boxWLogical = 340, fontPx = 22, fontCss = 'sans-serif', bold = false, italic = false) {
    if (typeof document === 'undefined') return String(rawText || '').split(/\r?\n/);
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    if (!ctx) return String(rawText || '').split(/\r?\n/);
    ctx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${fontPx}px ${fontCss}`;
    const maxW = Math.max(32, boxWLogical - 12);
    const out = [];
    for (const para of String(rawText || '').split(/\r?\n/)) {
        if (!para) {
            out.push('');
            continue;
        }
        const words = para.split(/(\s+)/);
        let current = '';
        for (const token of words) {
            const next = current + token;
            if (current && ctx.measureText(next).width > maxW) {
                out.push(current.trimEnd());
                current = token.trimStart();
            } else {
                current = next;
            }
        }
        if (current || out.length === 0) out.push(current);
    }
    return out;
}

function drawTextBoxesToPdf(pdf, textBoxes = [], logicalW, widthMm, pageTemplate = 'lined', backgroundType = 'paper', paperTheme = 'classic') {
    if (!Array.isArray(textBoxes) || textBoxes.length === 0) return;
    const pxToMm = widthMm / logicalW;
    const metrics = getPaperLineMetrics(pageTemplate, backgroundType);

    for (const tb of textBoxes) {
        if (!tb) continue;
        const xMm = (Number(tb.x) || 80) * pxToMm;
        const yMm = (Number(tb.y) || 80) * pxToMm;
        const boxWLogical = Math.max(60, Number(tb.w) || 340);
        const wMm = Math.max(20, boxWLogical * pxToMm);
        const fontPx = Number(tb.fontSize) || (tb.lineSnap ? metrics.defaultFontSize : 22);
        const fontPt = Math.max(7.5, Math.min(36, fontPx * pxToMm * 2.55));
        const lineStepLogical = tb.lineSnap && metrics.supportsSnap ? metrics.stepY : Math.round(fontPx * 1.28);
        const lineStepMm = tb.lineSnap && metrics.supportsSnap
            ? (metrics.stepY * pxToMm)
            : (fontPt * 0.44);
        const inkHex = resolvePrintInkHex(tb.colorId || 'ink', tb.color || '', paperTheme);
        const [r, g, b] = hexToRgb(inkHex);
        const fontMeta = resolveTextBoxFontMeta(tb.fontFamily);
        const useItalic = Boolean(tb.italic || fontMeta.pdfItalic);
        const fontStyle = tb.bold
            ? (useItalic ? 'bolditalic' : 'bold')
            : (useItalic ? 'italic' : 'normal');

        pdf.setFont(fontMeta.pdfFont || 'helvetica', fontStyle);
        pdf.setFontSize(fontPt);
        pdf.setTextColor(r, g, b);

        if (tb.kind === 'checklist') {
            let curY = yMm + 4.5;
            const boxMm = Math.max(3.2, Math.min(5.2, fontPt * 0.28));
            for (const item of (tb.items || [])) {
                const txt = String(item?.text || '').trim();
                pdf.setDrawColor(115, 108, 98);
                pdf.setLineWidth(0.32);
                if (item?.done) {
                    pdf.setFillColor(45, 105, 76);
                    pdf.roundedRect(xMm + 2, curY - boxMm + 0.6, boxMm, boxMm, 0.7, 0.7, 'FD');
                    pdf.setDrawColor(255, 255, 255);
                    pdf.setLineWidth(0.45);
                    pdf.line(xMm + 2.7, curY - boxMm * 0.42 + 0.6, xMm + 2 + boxMm * 0.42, curY - 0.1);
                    pdf.line(xMm + 2 + boxMm * 0.42, curY - 0.1, xMm + 2 + boxMm - 0.6, curY - boxMm + 1.4);
                } else {
                    pdf.roundedRect(xMm + 2, curY - boxMm + 0.6, boxMm, boxMm, 0.7, 0.7, 'S');
                }
                if (txt) {
                    if (hasNonWinAnsiChars(txt)) {
                        const wrapped = wrapUnicodeParagraphs(txt, Math.max(48, boxWLogical - (boxMm + 4.2) / pxToMm - 8), fontPx, fontMeta.cssFamily, Boolean(tb.bold), Boolean(tb.italic));
                        const rendered = renderUnicodeLinesToPng({
                            lines: wrapped,
                            boxWLogical: Math.max(48, boxWLogical - (boxMm + 4.2) / pxToMm - 8),
                            fontPx,
                            lineStepLogical,
                            fontCss: fontMeta.cssFamily,
                            bold: Boolean(tb.bold),
                            italic: Boolean(tb.italic),
                            colorHex: inkHex,
                        });
                        if (rendered) {
                            pdf.addImage(
                                rendered.dataUrl,
                                'PNG',
                                xMm + boxMm + 3.6,
                                curY - fontPt * 0.36,
                                rendered.wLogical * pxToMm,
                                rendered.hLogical * pxToMm,
                                undefined,
                                'FAST'
                            );
                        }
                        curY += Math.max(lineStepMm + 1.4, wrapped.length * lineStepMm + 1.4);
                    } else {
                        const wrapped = pdf.splitTextToSize(txt, Math.max(12, wMm - boxMm - 6));
                        pdf.text(wrapped, xMm + boxMm + 4.2, curY);
                        if (item?.done) {
                            const strikeY = curY - fontPt * 0.11;
                            const firstW = Math.min(wMm - boxMm - 6, pdf.getTextWidth(wrapped[0] || ''));
                            pdf.setDrawColor(r, g, b);
                            pdf.setLineWidth(0.25);
                            pdf.line(xMm + boxMm + 4.2, strikeY, xMm + boxMm + 4.2 + firstW, strikeY);
                        }
                        curY += Math.max(lineStepMm + 1.4, wrapped.length * lineStepMm + 1.4);
                    }
                } else {
                    curY += lineStepMm + 1.4;
                }
            }
            continue;
        }

        const rawText = String(tb.text || '');
        if (!rawText.trim()) continue;
        if (hasNonWinAnsiChars(rawText)) {
            const wrapped = wrapUnicodeParagraphs(rawText, boxWLogical, fontPx, fontMeta.cssFamily, Boolean(tb.bold), Boolean(tb.italic));
            const rendered = renderUnicodeLinesToPng({
                lines: wrapped,
                boxWLogical,
                fontPx,
                lineStepLogical,
                fontCss: fontMeta.cssFamily,
                bold: Boolean(tb.bold),
                italic: Boolean(tb.italic),
                colorHex: inkHex,
                baselineOffsetPx: (tb.lineSnap && metrics.supportsSnap) ? (metrics.stepY * 0.76) : null,
            });
            if (rendered) {
                pdf.addImage(
                    rendered.dataUrl,
                    'PNG',
                    xMm + 1.2,
                    yMm,
                    rendered.wLogical * pxToMm,
                    rendered.hLogical * pxToMm,
                    undefined,
                    'FAST'
                );
                continue;
            }
        }
        const innerW = Math.max(12, wMm - 4);
        const lines = pdf.splitTextToSize(rawText, innerW);
        if (tb.lineSnap && metrics.supportsSnap) {
            const baselineOffsetMm = (metrics.stepY * 0.76) * pxToMm;
            lines.forEach((lineStr, idx) => {
                pdf.text(lineStr, xMm + 2.0, yMm + baselineOffsetMm + idx * lineStepMm);
            });
        } else {
            pdf.text(lines, xMm + 2.2, yMm + fontPt * 0.42 + 1.5, { lineHeightFactor: 1.28 });
        }
    }
}

export async function exportNotebookToPdf(notebook, {
    getAssetDataUrl = async () => '',
    getAssetUrlById = null,
    includePaperPattern = true,
    fileName = '',
    onProgress = null,
} = {}) {
    if (!notebook || !Array.isArray(notebook.pages) || notebook.pages.length === 0) {
        throw new Error('Keine Seiten zum Exportieren vorhanden.');
    }

    const pages = notebook.pages;
    const first = pages[0];
    const firstSize = computePdfPageMmSize(first.width || A4_PAGE_WIDTH, first.height || A4_PAGE_HEIGHT);
    const pdf = new jsPDF({
        orientation: firstSize.orientation,
        unit: 'mm',
        format: [firstSize.widthMm, firstSize.heightMm],
        compress: true,
    });

    for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const logicalW = Number(page.width) || A4_PAGE_WIDTH;
        const logicalH = Number(page.height) || A4_PAGE_HEIGHT;
        const size = computePdfPageMmSize(logicalW, logicalH);
        const pxToMm = size.widthMm / logicalW;

        if (i > 0) {
            pdf.addPage([size.widthMm, size.heightMm], size.orientation);
        }
        if (typeof onProgress === 'function') {
            onProgress({ current: i + 1, total: pages.length });
        }

        const paperTheme = page.paperTheme || notebook.paperTheme || 'classic';
        if (paperTheme === 'dark') {
            pdf.setFillColor(22, 26, 29);
        } else if (paperTheme === 'cream') {
            pdf.setFillColor(251, 246, 234);
        } else {
            pdf.setFillColor(255, 255, 255);
        }
        pdf.rect(0, 0, size.widthMm, size.heightMm, 'F');

        const pageTpl = page.template || notebook.paperTemplate || 'lined';
        if (page.backgroundType === 'scan' || page.backgroundType === 'pdf') {
            const bgDataUrl = await getAssetDataUrl(page);
            if (bgDataUrl) {
                const imgFmt = bgDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
                pdf.addImage(bgDataUrl, imgFmt, 0, 0, size.widthMm, size.heightMm, undefined, 'FAST');
            }
        } else if (includePaperPattern) {
            drawVectorPaperTemplate(pdf, pageTpl, size.widthMm, size.heightMm, logicalW, paperTheme);
        }

        const orderedImages = (page.images || []).slice().sort((a, b) => (Number(a?.zIndex) || 0) - (Number(b?.zIndex) || 0));
        for (const imgItem of orderedImages) {
            if (!imgItem?.assetId) continue;
            const rawImgUrl = typeof getAssetUrlById === 'function'
                ? await getAssetUrlById(imgItem.assetId, imgItem.driveFileId || '')
                : await getAssetDataUrl({
                    backgroundType: 'scan',
                    backgroundAssetId: imgItem.assetId,
                    backgroundDriveFileId: imgItem.driveFileId || null,
                });
            if (!rawImgUrl) continue;
            const hasCropRect = Boolean(imgItem.cropRect && typeof imgItem.cropRect === 'object');
            const preparedUrl = await renderCroppedRotatedImageDataUrl(
                rawImgUrl,
                hasCropRect ? imgItem.cropRect : (imgItem.crop || {}),
                imgItem.rotation,
                { cropUnit: hasCropRect ? 'percent' : 'auto' }
            );
            const imgFmt = preparedUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
            pdf.addImage(
                preparedUrl,
                imgFmt,
                (Number(imgItem.x) || 60) * pxToMm,
                (Number(imgItem.y) || 60) * pxToMm,
                Math.max(8, (Number(imgItem.w) || 260) * pxToMm),
                Math.max(8, (Number(imgItem.h) || 200) * pxToMm),
                undefined,
                'FAST'
            );
        }

        const highlighterPng = renderStrokesAndShapesToPng(page.strokes, [], logicalW, logicalH, { toolFilter: 'highlighter', paperTheme });
        if (highlighterPng) {
            pdf.addImage(highlighterPng, 'PNG', 0, 0, size.widthMm, size.heightMm, undefined, 'FAST');
        }

        const orderedStickers = (page.stickers || []).slice().sort((a, b) => (Number(a?.zIndex) || 0) - (Number(b?.zIndex) || 0));
        drawStickersToPdf(pdf, orderedStickers, logicalW, size.widthMm);
        drawTextBoxesToPdf(pdf, page.textBoxes, logicalW, size.widthMm, pageTpl, page.backgroundType || 'paper', paperTheme);

        const penAndShapesPng = renderStrokesAndShapesToPng(page.strokes, page.shapes, logicalW, logicalH, { toolFilter: 'pen', paperTheme });
        if (penAndShapesPng) {
            pdf.addImage(penAndShapesPng, 'PNG', 0, 0, size.widthMm, size.heightMm, undefined, 'FAST');
        }

        drawTapesToPdf(pdf, page.tapes, logicalW, size.widthMm);
    }

    const baseTitle = String(fileName || notebook.title || 'Schooly-Blatt')
        .replace(/[\\/:*?"<>|]+/g, '_')
        .trim() || 'Schooly-Blatt';
    const outName = baseTitle.toLowerCase().endsWith('.pdf') ? baseTitle : `${baseTitle}.pdf`;
    const blob = pdf.output('blob');

    let exportedViaNativeBridge = false;
    try {
        const androidBridge = typeof window !== 'undefined' ? window.SchoolyAndroidWidget : null;
        if (androidBridge && typeof androidBridge.exportBase64File === 'function') {
            const arrayBuf = await blob.arrayBuffer();
            const bytes = new Uint8Array(arrayBuf);
            let binary = '';
            const chunkSize = 0x8000;
            for (let i = 0; i < bytes.length; i += chunkSize) {
                binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
            }
            const b64 = btoa(binary);
            exportedViaNativeBridge = Boolean(androidBridge.exportBase64File(outName, 'application/pdf', b64));
        }
    } catch (_) {
        exportedViaNativeBridge = false;
    }

    if (!exportedViaNativeBridge) {
        pdf.save(outName);
    }
    return { blob, fileName: outName, pageCount: pages.length, nativeAndroid: exportedViaNativeBridge };
}
