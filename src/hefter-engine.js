import { getStroke } from 'perfect-freehand';

export const HEFTER_PAPER_TEMPLATES = [
    { id: 'lined', label: 'Liniert', desc: 'Saubere Schreiblinien mit Rand' },
    { id: 'grid', label: 'Kariert', desc: '5-mm-Mathe-Karomuster' },
    { id: 'dotted', label: 'Punktraster', desc: 'Dezente Punkte für Skizzen & Text' },
    { id: 'blank', label: 'Blanko', desc: 'Freies weißes / dunkles Blatt' },
    { id: 'cornell', label: 'Cornell', desc: 'Stichwort-Spalte, Notizen & Fazit' },
];

export const HEFTER_SECTION_PRESETS = [
    { kind: 'notes', name: 'Mitschriften', color: '#2d694c' },
    { kind: 'practice', name: 'Übungsteil', color: '#cf6500' },
    { kind: 'worksheets', name: 'Arbeitsblätter', color: '#1d4ed8' },
    { kind: 'exams', name: 'Klausuren', color: '#dc2626' },
];

export const HEFTER_SCAN_FILTERS = [
    { id: 'original', label: 'Original' },
    { id: 'contrast', label: 'Dokument-Klar' },
    { id: 'bw', label: 'S/W Scan' },
];

export const HEFTER_PEN_COLORS = [
    { id: 'ink', label: 'Tinte', light: '#1f1b16', dark: '#f5efe6' },
    { id: 'forest', label: 'Schooly-Grün', light: '#2d694c', dark: '#6ee7b7' },
    { id: 'royal', label: 'Blau', light: '#1d4ed8', dark: '#60a5fa' },
    { id: 'crimson', label: 'Rot', light: '#dc2626', dark: '#fb7185' },
    { id: 'amber', label: 'Orange', light: '#d97706', dark: '#fbbf24' },
    { id: 'violet', label: 'Lila', light: '#7c3aed', dark: '#c084fc' },
];

export const HEFTER_TEXT_FONTS = [
    {
        id: 'sans',
        label: 'Modern',
        shortLabel: 'Sans',
        cssFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
        pdfFont: 'helvetica',
        pdfItalic: false,
    },
    {
        id: 'serif',
        label: 'Buchschrift',
        shortLabel: 'Serif',
        cssFamily: "'Lora', Georgia, 'Times New Roman', serif",
        pdfFont: 'times',
        pdfItalic: false,
    },
    {
        id: 'handwriting',
        label: 'Handschrift',
        shortLabel: 'Hand',
        cssFamily: "'Patrick Hand', 'Segoe Script', cursive",
        pdfFont: 'times',
        pdfItalic: true,
    },
    {
        id: 'mono',
        label: 'Schreibmaschine',
        shortLabel: 'Mono',
        cssFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
        pdfFont: 'courier',
        pdfItalic: false,
    },
];

export function normalizeTextBoxFontFamily(fontFamily = 'sans') {
    const clean = String(fontFamily || 'sans').trim().toLowerCase();
    return HEFTER_TEXT_FONTS.some((f) => f.id === clean) ? clean : 'sans';
}

export function resolveTextBoxFontMeta(fontFamily = 'sans') {
    const id = normalizeTextBoxFontFamily(fontFamily);
    return HEFTER_TEXT_FONTS.find((f) => f.id === id) || HEFTER_TEXT_FONTS[0];
}

export const HEFTER_PEN_STYLES = [
    { id: 'fountain', label: 'Füller', thinning: 0.6, smoothing: 0.56, streamline: 0.52 },
    { id: 'ballpoint', label: 'Kuli', thinning: 0.12, smoothing: 0.44, streamline: 0.42 },
    { id: 'felt', label: 'Filzstift', thinning: 0.26, smoothing: 0.62, streamline: 0.58 },
];

export const HEFTER_HIGHLIGHTER_COLORS = [
    { id: 'yellow', label: 'Gelb', value: '#facc15' },
    { id: 'mint', label: 'Grün', value: '#34d399' },
    { id: 'sky', label: 'Blau', value: '#38bdf8' },
    { id: 'rose', label: 'Pink', value: '#f472b6' },
];

export const HEFTER_SHAPE_KINDS = [
    { id: 'line', label: 'Linie' },
    { id: 'arrow', label: 'Pfeil' },
    { id: 'rect', label: 'Rechteck' },
    { id: 'ellipse', label: 'Kreis' },
    { id: 'triangle', label: 'Dreieck' },
];

export const HEFTER_TAPE_COLORS = [
    { id: 'amber', label: 'Senf', value: '#e8a317' },
    { id: 'forest', label: 'Grün', value: '#2d694c' },
    { id: 'royal', label: 'Blau', value: '#2563eb' },
    { id: 'rose', label: 'Koralle', value: '#e11d48' },
];

export const HEFTER_COVER_STYLES = [
    { id: 'forest', label: 'Klassik Grün', bg: '#2d694c', accent: '#6ee7b7', pattern: 'stripe', textColor: '#ffffff' },
    { id: 'amber', label: 'Kraft Orange', bg: '#b45309', accent: '#fde68a', pattern: 'band', textColor: '#ffffff' },
    { id: 'oxford', label: 'Tiefblau', bg: '#1e3a8a', accent: '#93c5fd', pattern: 'grid', textColor: '#ffffff' },
    { id: 'crimson', label: 'Klausur Rot', bg: '#991b1b', accent: '#fca5a5', pattern: 'stripe', textColor: '#ffffff' },
    { id: 'linen', label: 'Leinen Sand', bg: '#e8dfd1', accent: '#2d694c', pattern: 'frame', textColor: '#1f1b16' },
    { id: 'slate', label: 'Schiefer Grau', bg: '#27272a', accent: '#f59e0b', pattern: 'dots', textColor: '#fafaf9' },
];

export const HEFTER_STICKER_PRESETS = [
    { id: 'sticky-note', label: 'Notizzettel', defaultW: 220, defaultH: 150, color: '#fef08a', text: 'Merke:' },
    { id: 'callout-important', label: 'Merksatz', defaultW: 320, defaultH: 110, color: '#2d694c', text: 'Wichtige Formel / Regel' },
    { id: 'coord-axes', label: 'Koordinatenkreuz', defaultW: 260, defaultH: 260, color: '#1f1b16', text: '' },
    { id: 'number-line', label: 'Zahlenstrahl', defaultW: 340, defaultH: 88, color: '#1f1b16', text: '' },
    { id: 'check-stamp', label: 'Erledigt', defaultW: 120, defaultH: 120, color: '#16a34a', text: '✓' },
    { id: 'question-stamp', label: 'Frage / Unklar', defaultW: 120, defaultH: 120, color: '#d97706', text: '?' },
];

export const A4_PAGE_WIDTH = 1000;
export const A4_PAGE_HEIGHT = 1414;

export function generateHefterId(prefix = 'hf') {
    try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
        }
    } catch (_) {}
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getPaperLineMetrics(templateId = 'lined', backgroundType = 'paper') {
    if (backgroundType === 'scan' || backgroundType === 'pdf') {
        return {
            supportsSnap: false,
            stepY: 32,
            offsetY: 0,
            stepX: 0,
            marginX: 48,
            defaultFontSize: 22,
            lineHeight: 30,
        };
    }
    const tpl = String(templateId || 'lined');
    if (tpl === 'grid') {
        return {
            supportsSnap: true,
            stepY: 28,
            offsetY: 0,
            stepX: 28,
            marginX: 28,
            defaultFontSize: 19,
            lineHeight: 28,
        };
    }
    if (tpl === 'dotted') {
        return {
            supportsSnap: true,
            stepY: 24,
            offsetY: 12,
            stepX: 24,
            marginX: 48,
            defaultFontSize: 18,
            lineHeight: 24,
        };
    }
    if (tpl === 'cornell') {
        return {
            supportsSnap: true,
            stepY: 36,
            offsetY: 56,
            stepX: 0,
            marginX: 296,
            defaultFontSize: 22,
            lineHeight: 36,
        };
    }
    if (tpl === 'lined') {
        return {
            supportsSnap: true,
            stepY: 36,
            offsetY: 56,
            stepX: 0,
            marginX: 132,
            defaultFontSize: 22,
            lineHeight: 36,
        };
    }
    return {
        supportsSnap: false,
        stepY: 32,
        offsetY: 0,
        stepX: 0,
        marginX: 48,
        defaultFontSize: 22,
        lineHeight: 30,
    };
}

export function snapCoordinatesToPaperLines({
    template = 'lined',
    backgroundType = 'paper',
    x = 80,
    y = 80,
    boxW = 360,
    pageW = A4_PAGE_WIDTH,
    pageH = A4_PAGE_HEIGHT,
    snapX = true,
} = {}) {
    const metrics = getPaperLineMetrics(template, backgroundType);
    if (!metrics.supportsSnap) {
        return {
            x: Math.max(20, Math.min(pageW - boxW - 20, Math.round(x))),
            y: Math.max(20, Math.min(pageH - 64, Math.round(y))),
            lineHeight: metrics.lineHeight,
            defaultFontSize: metrics.defaultFontSize,
            snapped: false,
        };
    }

    const rowIndex = Math.max(0, Math.round((y - metrics.offsetY - metrics.stepY * 0.45) / metrics.stepY));
    const rawSnapY = metrics.offsetY + rowIndex * metrics.stepY;
    const maxRows = Math.max(0, Math.floor((pageH - 40 - metrics.offsetY) / metrics.stepY));
    const finalY = Math.min(metrics.offsetY + maxRows * metrics.stepY, Math.max(metrics.offsetY, rawSnapY));

    let nextX = Math.round(x);
    if (snapX && metrics.stepX > 0) {
        nextX = Math.round(x / metrics.stepX) * metrics.stepX;
    } else if ((template === 'lined' || template === 'cornell') && nextX > metrics.marginX - 30 && nextX < metrics.marginX + 20) {
        nextX = metrics.marginX;
    }
    nextX = Math.max(16, Math.min(pageW - Math.min(boxW, pageW - 32) - 16, nextX));

    return {
        x: nextX,
        y: finalY,
        lineHeight: metrics.lineHeight,
        defaultFontSize: metrics.defaultFontSize,
        snapped: true,
    };
}

export function createHefterFolder({
    id,
    subjectId,
    halfYear = '',
    name = 'Allgemein',
    color = '#2d694c',
    sectionKind = 'custom',
    sortOrder = 0,
} = {}) {
    const now = Date.now();
    return {
        id: id || generateHefterId('fld'),
        subjectId: String(subjectId || ''),
        halfYear: String(halfYear || ''),
        name: String(name || 'Neuer Bereich').trim() || 'Neuer Bereich',
        color: String(color || '#2d694c'),
        sectionKind: String(sectionKind || 'custom'),
        sortOrder: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0,
        deleted: false,
        createdAt: now,
        updatedAt: now,
    };
}

export function buildDefaultSectionsForSubject({ subjectId, halfYear = '', existingFolders = [] } = {}) {
    const existingNames = new Set(
        (existingFolders || [])
            .filter((f) => f && !f.deleted && f.subjectId === String(subjectId || ''))
            .map((f) => String(f.name || '').trim().toLowerCase())
    );
    const created = [];
    HEFTER_SECTION_PRESETS.forEach((preset, idx) => {
        if (existingNames.has(preset.name.toLowerCase())) return;
        created.push(createHefterFolder({
            subjectId,
            halfYear,
            name: preset.name,
            color: preset.color,
            sectionKind: preset.kind,
            sortOrder: idx,
        }));
    });
    return created;
}

export function createNotePage({
    id,
    pageIndex = 0,
    template = 'lined',
    backgroundType = 'paper',
    backgroundAssetId = null,
    backgroundDriveFileId = null,
    scanFilter = 'contrast',
    scanRotation = 0,
    pdfSourceName = '',
    pdfPageNumber = null,
    bookmarked = false,
    width = A4_PAGE_WIDTH,
    height = A4_PAGE_HEIGHT,
} = {}) {
    const cleanBgType = ['paper', 'scan', 'pdf'].includes(backgroundType) ? backgroundType : 'paper';
    return {
        id: id || generateHefterId('pg'),
        pageIndex: Number.isFinite(Number(pageIndex)) ? Number(pageIndex) : 0,
        template: HEFTER_PAPER_TEMPLATES.some((t) => t.id === template) ? template : 'lined',
        backgroundType: cleanBgType,
        backgroundAssetId: backgroundAssetId || null,
        backgroundDriveFileId: backgroundDriveFileId || null,
        scanFilter: ['original', 'contrast', 'bw'].includes(scanFilter) ? scanFilter : 'contrast',
        scanRotation: Number(scanRotation) || 0,
        pdfSourceName: pdfSourceName ? String(pdfSourceName) : '',
        pdfPageNumber: Number.isFinite(Number(pdfPageNumber)) && Number(pdfPageNumber) > 0 ? Number(pdfPageNumber) : null,
        bookmarked: Boolean(bookmarked),
        width: Number(width) || A4_PAGE_WIDTH,
        height: Number(height) || A4_PAGE_HEIGHT,
        strokes: [],
        shapes: [],
        textBoxes: [],
        images: [],
        stickers: [],
        tapes: [],
        deletedStrokeIds: [],
        deletedShapeIds: [],
        deletedTextBoxIds: [],
        deletedImageIds: [],
        deletedStickerIds: [],
        deletedTapeIds: [],
        updatedAt: Date.now(),
    };
}

export function normalizePageIndices(pages = []) {
    return (Array.isArray(pages) ? pages : [])
        .filter(Boolean)
        .map((p, idx) => ({ ...p, pageIndex: idx }));
}

export function insertNotePageAfter(pages = [], afterPageId = '', newPageProps = {}) {
    const list = Array.isArray(pages) ? [...pages] : [];
    const idx = afterPageId ? list.findIndex((p) => p && p.id === afterPageId) : list.length - 1;
    const insertAt = idx >= 0 ? idx + 1 : list.length;
    const created = createNotePage({ ...newPageProps, pageIndex: insertAt });
    list.splice(insertAt, 0, created);
    return { pages: normalizePageIndices(list), insertedPage: created, insertedIndex: insertAt };
}

export function moveNotebookPage(pages = [], pageId = '', delta = 0) {
    const list = Array.isArray(pages) ? [...pages] : [];
    const idx = list.findIndex((p) => p && p.id === pageId);
    if (idx < 0) return normalizePageIndices(list);
    const targetIdx = Math.max(0, Math.min(list.length - 1, idx + (Number(delta) || 0)));
    if (targetIdx === idx) return normalizePageIndices(list);
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    return normalizePageIndices(list).map((p) => (
        p.id === pageId || Math.abs((p.pageIndex || 0) - targetIdx) <= Math.abs(idx - targetIdx)
            ? { ...p, updatedAt: Date.now() }
            : p
    ));
}

export function parsePdfPageRange(rangeInput = '', totalPages = 1) {
    const maxPages = Math.max(1, Math.floor(Number(totalPages) || 1));
    const raw = String(rangeInput || '').trim();
    if (!raw) {
        return Array.from({ length: maxPages }, (_, i) => i + 1);
    }
    const chosen = new Set();
    const parts = raw.split(/[;,]+/).map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
        const rangeMatch = part.match(/^(\d+)\s*[-–]\s*(\d+)$/);
        if (rangeMatch) {
            let a = Math.max(1, Math.min(maxPages, parseInt(rangeMatch[1], 10)));
            let b = Math.max(1, Math.min(maxPages, parseInt(rangeMatch[2], 10)));
            if (a > b) [a, b] = [b, a];
            for (let n = a; n <= b; n++) chosen.add(n);
            continue;
        }
        if (/^\d+$/.test(part)) {
            const num = parseInt(part, 10);
            if (num >= 1 && num <= maxPages) chosen.add(num);
        }
    }
    if (chosen.size === 0) {
        return Array.from({ length: maxPages }, (_, i) => i + 1);
    }
    return Array.from(chosen).sort((a, b) => a - b);
}

export function computePdfPageMmSize(width = A4_PAGE_WIDTH, height = A4_PAGE_HEIGHT) {
    const w = Math.max(100, Number(width) || A4_PAGE_WIDTH);
    const h = Math.max(100, Number(height) || A4_PAGE_HEIGHT);
    if (w > h) {
        const widthMm = 297;
        const heightMm = Math.round((widthMm * (h / w)) * 100) / 100;
        return { widthMm, heightMm, orientation: 'l' };
    }
    const widthMm = 210;
    const heightMm = Math.round((widthMm * (h / w)) * 100) / 100;
    return { widthMm, heightMm, orientation: 'p' };
}

export function applyScanFilterToImageData(data, filterMode = 'contrast') {
    if (!data || !data.length || filterMode === 'original') return data;
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        if (filterMode === 'bw') {
            let v;
            if (luma > 185) {
                v = 255;
            } else if (luma < 92) {
                v = Math.max(12, Math.round(luma * 0.45));
            } else {
                v = Math.min(255, Math.max(0, Math.round(((luma - 92) / (185 - 92)) * 240)));
            }
            data[i] = v;
            data[i + 1] = v;
            data[i + 2] = v;
        } else {
            const contrastFactor = 1.28;
            const brightBoost = 16;
            const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
            let nr = clamp((r - 128) * contrastFactor + 128 + brightBoost);
            let ng = clamp((g - 128) * contrastFactor + 128 + brightBoost);
            let nb = clamp((b - 128) * contrastFactor + 128 + brightBoost);
            if (luma > 205) {
                const lift = Math.min(1, (luma - 205) / 50);
                nr = clamp(nr + (255 - nr) * lift * 0.72);
                ng = clamp(ng + (255 - ng) * lift * 0.72);
                nb = clamp(nb + (255 - nb) * lift * 0.72);
            }
            data[i] = nr;
            data[i + 1] = ng;
            data[i + 2] = nb;
        }
    }
    return data;
}

export function createNotebookDoc({
    id,
    subjectId,
    folderId = '',
    halfYear = '',
    title = 'Unbenanntes Blatt',
    type = 'note',
    paperTemplate = 'lined',
    coverStyleId = 'forest',
    taskId = null,
} = {}) {
    const now = Date.now();
    const validCover = HEFTER_COVER_STYLES.some((c) => c.id === coverStyleId) ? coverStyleId : 'forest';
    return {
        id: id || generateHefterId('doc'),
        subjectId: String(subjectId || ''),
        folderId: String(folderId || ''),
        halfYear: String(halfYear || ''),
        title: String(title || 'Unbenanntes Blatt').trim() || 'Unbenanntes Blatt',
        type: type || 'note',
        paperTemplate: HEFTER_PAPER_TEMPLATES.some((t) => t.id === paperTemplate) ? paperTemplate : 'lined',
        coverStyleId: validCover,
        taskId: taskId || null,
        pages: [createNotePage({ pageIndex: 0, template: paperTemplate })],
        deleted: false,
        createdAt: now,
        updatedAt: now,
    };
}

export function getSvgPathFromStroke(stroke) {
    if (!Array.isArray(stroke) || stroke.length === 0) return '';
    const d = [];
    const len = stroke.length;
    if (len < 3) {
        const [x0, y0] = stroke[0];
        d.push(`M ${x0.toFixed(2)} ${y0.toFixed(2)}`);
        for (let i = 1; i < len; i++) {
            d.push(`L ${stroke[i][0].toFixed(2)} ${stroke[i][1].toFixed(2)}`);
        }
        return d.join(' ');
    }
    const avg = (a, b) => (a + b) / 2;
    let [x0, y0] = stroke[0];
    let [x1, y1] = stroke[1];
    d.push(`M ${x0.toFixed(2)} ${y0.toFixed(2)}`);
    d.push(`Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${avg(x0, x1).toFixed(2)} ${avg(y0, y1).toFixed(2)}`);
    for (let i = 1; i < len - 1; i++) {
        const [ax, ay] = stroke[i];
        const [bx, by] = stroke[i + 1];
        d.push(`Q ${ax.toFixed(2)} ${ay.toFixed(2)} ${avg(ax, bx).toFixed(2)} ${avg(ay, by).toFixed(2)}`);
    }
    const [lastX, lastY] = stroke[len - 1];
    d.push(`L ${lastX.toFixed(2)} ${lastY.toFixed(2)} Z`);
    return d.join(' ');
}

export function getPerfectInkPath(points, { tool = 'pen', penStyle = 'fountain', size = 4.2, simulatePressure = false } = {}) {
    if (!Array.isArray(points) || points.length === 0) return '';
    if (tool === 'highlighter') {
        const outline = getStroke(points, {
            size: Math.max(14, Number(size) || 22),
            thinning: 0.08,
            smoothing: 0.65,
            streamline: 0.65,
            easing: (t) => t,
            simulatePressure: false,
            start: { cap: true, taper: 0 },
            end: { cap: true, taper: 0 },
        });
        return getSvgPathFromStroke(outline);
    }
    const styleSpec = HEFTER_PEN_STYLES.find((s) => s.id === penStyle) || HEFTER_PEN_STYLES[0];
    const effectiveSimulate = penStyle === 'ballpoint' ? false : Boolean(simulatePressure);
    const outline = getStroke(points, {
        size: Math.max(1.5, Number(size) || 4.2),
        thinning: styleSpec.thinning,
        smoothing: styleSpec.smoothing,
        streamline: styleSpec.streamline,
        simulatePressure: effectiveSimulate,
        start: { cap: true, taper: 0 },
        end: { cap: true, taper: 0 },
    });
    return getSvgPathFromStroke(outline);
}

export function getShapeSvgPath(shape) {
    if (!shape) return '';
    const kind = shape.kind || 'rect';
    const x1 = Number(shape.x1) || 0;
    const y1 = Number(shape.y1) || 0;
    const x2 = Number(shape.x2) || 0;
    const y2 = Number(shape.y2) || 0;

    if (kind === 'line') {
        return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }
    if (kind === 'arrow') {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headLen = Math.max(14, Math.min(28, Math.hypot(x2 - x1, y2 - y1) * 0.22));
        const ax1 = x2 - headLen * Math.cos(angle - Math.PI / 6);
        const ay1 = y2 - headLen * Math.sin(angle - Math.PI / 6);
        const ax2 = x2 - headLen * Math.cos(angle + Math.PI / 6);
        const ay2 = y2 - headLen * Math.sin(angle + Math.PI / 6);
        return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} M ${ax1.toFixed(1)} ${ay1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${ax2.toFixed(1)} ${ay2.toFixed(1)}`;
    }
    const minX = Math.min(x1, x2);
    const minY = Math.min(y1, y2);
    const w = Math.max(4, Math.abs(x2 - x1));
    const h = Math.max(4, Math.abs(y2 - y1));

    if (kind === 'rect') {
        return `M ${minX.toFixed(1)} ${minY.toFixed(1)} H ${(minX + w).toFixed(1)} V ${(minY + h).toFixed(1)} H ${minX.toFixed(1)} Z`;
    }
    if (kind === 'triangle') {
        const topX = minX + w / 2;
        return `M ${topX.toFixed(1)} ${minY.toFixed(1)} L ${(minX + w).toFixed(1)} ${(minY + h).toFixed(1)} L ${minX.toFixed(1)} ${(minY + h).toFixed(1)} Z`;
    }
    if (kind === 'ellipse') {
        const cx = minX + w / 2;
        const cy = minY + h / 2;
        const rx = w / 2;
        const ry = h / 2;
        return `M ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx + rx).toFixed(1)} ${cy.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} Z`;
    }
    return '';
}

export function detectSimpleGeometricShape(points = []) {
    if (!Array.isArray(points) || points.length < 4) return null;
    const first = points[0];
    const last = points[points.length - 1];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let totalLen = 0;

    for (let i = 0; i < points.length; i++) {
        const [x, y] = points[i];
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if (i > 0) totalLen += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
    }
    const w = maxX - minX;
    const h = maxY - minY;
    const span = Math.hypot(w, h);
    if (span < 28 || totalLen < 24) return null;

    const endDist = Math.hypot(last[0] - first[0], last[1] - first[1]);
    // 1. Gerade Linie erkennen (Pfadlänge nahe Direktabstand Start -> Ende)
    if (endDist > 24 && totalLen / endDist <= 1.14) {
        let maxDeviation = 0;
        for (let i = 1; i < points.length - 1; i++) {
            const d = Math.sqrt(pointToSegmentDistSq(points[i][0], points[i][1], first[0], first[1], last[0], last[1]));
            if (d > maxDeviation) maxDeviation = d;
        }
        if (maxDeviation <= Math.max(14, endDist * 0.08)) {
            return { kind: 'line', x1: Math.round(first[0]), y1: Math.round(first[1]), x2: Math.round(last[0]), y2: Math.round(last[1]) };
        }
    }

    // 2. Geschlossene Form (Rechteck / Ellipse) wenn Start und Ende nah beieinander liegen
    if (endDist <= Math.max(42, span * 0.28) && w >= 24 && h >= 24) {
        const cx = minX + w / 2;
        const cy = minY + h / 2;
        const rx = w / 2;
        const ry = h / 2;
        let ellipseErrSum = 0;
        let rectErrSum = 0;

        for (const [px, py] of points) {
            const normR = Math.hypot((px - cx) / Math.max(1, rx), (py - cy) / Math.max(1, ry));
            ellipseErrSum += Math.abs(normR - 1);

            const edgeDist = Math.min(
                Math.abs(px - minX),
                Math.abs(px - maxX),
                Math.abs(py - minY),
                Math.abs(py - maxY)
            );
            rectErrSum += edgeDist / Math.max(1, Math.min(w, h) / 2);
        }

        const avgEllipseErr = ellipseErrSum / points.length;
        const avgRectErr = rectErrSum / points.length;
        if (avgEllipseErr < 0.24 && avgEllipseErr <= avgRectErr + 0.02) {
            return { kind: 'ellipse', x1: Math.round(minX), y1: Math.round(minY), x2: Math.round(maxX), y2: Math.round(maxY) };
        }
        if (avgRectErr < 0.24) {
            return { kind: 'rect', x1: Math.round(minX), y1: Math.round(minY), x2: Math.round(maxX), y2: Math.round(maxY) };
        }
    }
    return null;
}

function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
        const rx = px - x1;
        const ry = py - y1;
        return rx * rx + ry * ry;
    }
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    const rx = px - projX;
    const ry = py - projY;
    return rx * rx + ry * ry;
}

export function hitTestStroke(stroke, x, y, eraserRadius = 14) {
    const pts = stroke?.points;
    if (!Array.isArray(pts) || pts.length === 0) return false;
    const halfStroke = (Number(stroke.width) || 4) / 2;
    const maxDist = Math.max(4, Number(eraserRadius) || 14) + halfStroke;
    const maxDistSq = maxDist * maxDist;

    if (pts.length === 1) {
        const dx = x - pts[0][0];
        const dy = y - pts[0][1];
        return dx * dx + dy * dy <= maxDistSq;
    }
    for (let i = 0; i < pts.length - 1; i++) {
        const dSq = pointToSegmentDistSq(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (dSq <= maxDistSq) return true;
    }
    return false;
}

export function hitTestShape(shape, x, y, radius = 14) {
    if (!shape) return false;
    const kind = shape.kind || 'rect';
    const x1 = Number(shape.x1) || 0;
    const y1 = Number(shape.y1) || 0;
    const x2 = Number(shape.x2) || 0;
    const y2 = Number(shape.y2) || 0;
    const maxDist = Math.max(6, Number(radius) || 14) + (Number(shape.width) || 3) / 2;
    const maxDistSq = maxDist * maxDist;

    if (kind === 'line' || kind === 'arrow') {
        return pointToSegmentDistSq(x, y, x1, y1, x2, y2) <= maxDistSq;
    }
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    if (kind === 'rect') {
        return (
            pointToSegmentDistSq(x, y, minX, minY, maxX, minY) <= maxDistSq ||
            pointToSegmentDistSq(x, y, maxX, minY, maxX, maxY) <= maxDistSq ||
            pointToSegmentDistSq(x, y, maxX, maxY, minX, maxY) <= maxDistSq ||
            pointToSegmentDistSq(x, y, minX, maxY, minX, minY) <= maxDistSq
        );
    }
    if (kind === 'triangle') {
        const topX = (minX + maxX) / 2;
        return (
            pointToSegmentDistSq(x, y, topX, minY, maxX, maxY) <= maxDistSq ||
            pointToSegmentDistSq(x, y, maxX, maxY, minX, maxY) <= maxDistSq ||
            pointToSegmentDistSq(x, y, minX, maxY, topX, minY) <= maxDistSq
        );
    }
    if (kind === 'ellipse') {
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        const rx = Math.max(4, (maxX - minX) / 2);
        const ry = Math.max(4, (maxY - minY) / 2);
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        return Math.abs(d - 1) * Math.min(rx, ry) <= maxDist;
    }
    return false;
}

export function pointInPolygon(x, y, polygon = []) {
    if (!Array.isArray(polygon) || polygon.length < 3) return false;
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = polygon[i][0], yi = polygon[i][1];
        const xj = polygon[j][0], yj = polygon[j][1];
        const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-7) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

export function selectPageItemsInLasso(page, polygon = []) {
    if (!page || !Array.isArray(polygon) || polygon.length < 3) {
        return { strokeIds: [], shapeIds: [], textBoxIds: [], imageIds: [], stickerIds: [], tapeIds: [], bounds: null, count: 0 };
    }
    const rectCenterInPoly = (item, defW = 120, defH = 64) => {
        const cx = (Number(item.x) || 0) + (Number(item.w) || defW) / 2;
        const cy = (Number(item.y) || 0) + (Number(item.h) || defH) / 2;
        return pointInPolygon(cx, cy, polygon);
    };

    const strokeIds = [];
    for (const st of (page.strokes || [])) {
        if (!st?.points?.length) continue;
        const step = Math.max(1, Math.floor(st.points.length / 8));
        let hit = false;
        for (let i = 0; i < st.points.length; i += step) {
            if (pointInPolygon(st.points[i][0], st.points[i][1], polygon)) {
                hit = true;
                break;
            }
        }
        if (hit) strokeIds.push(st.id);
    }

    const shapeIds = [];
    for (const sh of (page.shapes || [])) {
        const cx = ((Number(sh.x1) || 0) + (Number(sh.x2) || 0)) / 2;
        const cy = ((Number(sh.y1) || 0) + (Number(sh.y2) || 0)) / 2;
        if (pointInPolygon(cx, cy, polygon) || pointInPolygon(Number(sh.x1) || 0, Number(sh.y1) || 0, polygon)) {
            shapeIds.push(sh.id);
        }
    }

    const textBoxIds = (page.textBoxes || []).filter((tb) => rectCenterInPoly(tb, 260, 64)).map((tb) => tb.id);
    const imageIds = (page.images || []).filter((img) => rectCenterInPoly(img, 240, 180)).map((img) => img.id);
    const stickerIds = (page.stickers || []).filter((stk) => rectCenterInPoly(stk, 160, 100)).map((stk) => stk.id);
    const tapeIds = (page.tapes || []).filter((tp) => rectCenterInPoly(tp, 160, 38)).map((tp) => tp.id);

    const bounds = computeSelectionBounds(page, { strokeIds, shapeIds, textBoxIds, imageIds, stickerIds, tapeIds });
    const count = strokeIds.length + shapeIds.length + textBoxIds.length + imageIds.length + stickerIds.length + tapeIds.length;
    return { strokeIds, shapeIds, textBoxIds, imageIds, stickerIds, tapeIds, bounds, count };
}

export function computeSelectionBounds(page, sel) {
    if (!page || !sel) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const expandPt = (x, y) => {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
    };
    const expandBox = (item, defW = 120, defH = 64) => {
        const x = Number(item.x) || 0;
        const y = Number(item.y) || 0;
        const w = Number(item.w) || defW;
        const h = Number(item.h) || defH;
        expandPt(x, y);
        expandPt(x + w, y + h);
    };

    const sSet = new Set(sel.strokeIds || []);
    const shSet = new Set(sel.shapeIds || []);
    const tbSet = new Set(sel.textBoxIds || []);
    const imgSet = new Set(sel.imageIds || []);
    const stkSet = new Set(sel.stickerIds || []);
    const tpSet = new Set(sel.tapeIds || []);

    for (const st of (page.strokes || [])) {
        if (!sSet.has(st.id)) continue;
        for (const pt of (st.points || [])) expandPt(pt[0], pt[1]);
    }
    for (const sh of (page.shapes || [])) {
        if (!shSet.has(sh.id)) continue;
        expandPt(Number(sh.x1) || 0, Number(sh.y1) || 0);
        expandPt(Number(sh.x2) || 0, Number(sh.y2) || 0);
    }
    for (const tb of (page.textBoxes || [])) if (tbSet.has(tb.id)) expandBox(tb, 260, 64);
    for (const img of (page.images || [])) if (imgSet.has(img.id)) expandBox(img, 240, 180);
    for (const stk of (page.stickers || [])) if (stkSet.has(stk.id)) expandBox(stk, 160, 100);
    for (const tp of (page.tapes || [])) if (tpSet.has(tp.id)) expandBox(tp, 160, 38);

    if (!Number.isFinite(minX)) return null;
    return {
        x: Math.max(0, Math.round(minX - 10)),
        y: Math.max(0, Math.round(minY - 10)),
        w: Math.max(24, Math.round(maxX - minX + 20)),
        h: Math.max(24, Math.round(maxY - minY + 20)),
    };
}

export function translateLassoSelectionOnPage(page, sel, dx = 0, dy = 0) {
    if (!page || !sel || (!dx && !dy)) return;
    const now = Date.now();
    const sSet = new Set(sel.strokeIds || []);
    const shSet = new Set(sel.shapeIds || []);
    const tbSet = new Set(sel.textBoxIds || []);
    const imgSet = new Set(sel.imageIds || []);
    const stkSet = new Set(sel.stickerIds || []);
    const tpSet = new Set(sel.tapeIds || []);

    for (const st of (page.strokes || [])) {
        if (!sSet.has(st.id)) continue;
        st.points = (st.points || []).map((pt) => [
            Math.round((pt[0] + dx) * 10) / 10,
            Math.round((pt[1] + dy) * 10) / 10,
            pt[2] ?? 0.5,
        ]);
        st.pathData = getPerfectInkPath(st.points, {
            tool: st.tool === 'highlighter' ? 'highlighter' : 'pen',
            penStyle: st.penStyle || 'fountain',
            size: Number(st.width) || 4.4,
            simulatePressure: Boolean(st.simulatePressure),
        });
        st.updatedAt = now;
    }
    for (const sh of (page.shapes || [])) {
        if (!shSet.has(sh.id)) continue;
        sh.x1 = Math.round((Number(sh.x1) || 0) + dx);
        sh.y1 = Math.round((Number(sh.y1) || 0) + dy);
        sh.x2 = Math.round((Number(sh.x2) || 0) + dx);
        sh.y2 = Math.round((Number(sh.y2) || 0) + dy);
        sh.updatedAt = now;
    }
    const moveBoxList = (arr, idSet) => {
        for (const item of (arr || [])) {
            if (!idSet.has(item.id)) continue;
            item.x = Math.round((Number(item.x) || 0) + dx);
            item.y = Math.round((Number(item.y) || 0) + dy);
            item.updatedAt = now;
        }
    };
    moveBoxList(page.textBoxes, tbSet);
    moveBoxList(page.images, imgSet);
    moveBoxList(page.stickers, stkSet);
    moveBoxList(page.tapes, tpSet);
}

export function mergeEntityListById(localList = [], remoteList = [], deletedIds = []) {
    const tombstones = new Set((deletedIds || []).map(String));
    const byId = new Map();
    const ingest = (list) => {
        if (!Array.isArray(list)) return;
        for (const item of list) {
            if (!item || !item.id || tombstones.has(String(item.id))) continue;
            const prev = byId.get(item.id);
            if (!prev || (Number(item.updatedAt) || 0) >= (Number(prev.updatedAt) || 0)) {
                byId.set(item.id, item);
            }
        }
    };
    ingest(remoteList);
    ingest(localList);
    return Array.from(byId.values());
}

export function mergeNotebookDocs(localDoc, remoteDoc) {
    if (!localDoc) return remoteDoc || null;
    if (!remoteDoc) return localDoc;

    const localTs = Number(localDoc.updatedAt) || 0;
    const remoteTs = Number(remoteDoc.updatedAt) || 0;
    const newer = localTs >= remoteTs ? localDoc : remoteDoc;

    const localPages = new Map((localDoc.pages || []).map((p) => [p.id, p]));
    const remotePages = new Map((remoteDoc.pages || []).map((p) => [p.id, p]));
    const allPageIds = Array.from(new Set([
        ...(remoteDoc.pages || []).map((p) => p.id),
        ...(localDoc.pages || []).map((p) => p.id),
    ]));

    const mergedPages = allPageIds.map((pid, idx) => {
        const lp = localPages.get(pid);
        const rp = remotePages.get(pid);
        if (!lp) return rp;
        if (!rp) return lp;

        const pageNewer = (Number(lp.updatedAt) || 0) >= (Number(rp.updatedAt) || 0) ? lp : rp;
        const combineDeleted = (k) => Array.from(new Set([...(lp[k] || []), ...(rp[k] || [])]));
        const deletedStrokeIds = combineDeleted('deletedStrokeIds');
        const deletedShapeIds = combineDeleted('deletedShapeIds');
        const deletedTextBoxIds = combineDeleted('deletedTextBoxIds');
        const deletedImageIds = combineDeleted('deletedImageIds');
        const deletedStickerIds = combineDeleted('deletedStickerIds');
        const deletedTapeIds = combineDeleted('deletedTapeIds');

        return {
            ...pageNewer,
            pageIndex: Number.isFinite(Number(pageNewer.pageIndex)) ? Number(pageNewer.pageIndex) : idx,
            backgroundType: ['paper', 'scan', 'pdf'].includes(pageNewer.backgroundType) ? pageNewer.backgroundType : (lp.backgroundType || rp.backgroundType || 'paper'),
            backgroundAssetId: pageNewer.backgroundAssetId || lp.backgroundAssetId || rp.backgroundAssetId || null,
            backgroundDriveFileId: pageNewer.backgroundDriveFileId || lp.backgroundDriveFileId || rp.backgroundDriveFileId || null,
            scanFilter: pageNewer.scanFilter || lp.scanFilter || rp.scanFilter || 'contrast',
            scanRotation: Number.isFinite(Number(pageNewer.scanRotation)) ? Number(pageNewer.scanRotation) : 0,
            pdfSourceName: pageNewer.pdfSourceName || lp.pdfSourceName || rp.pdfSourceName || '',
            pdfPageNumber: pageNewer.pdfPageNumber || lp.pdfPageNumber || rp.pdfPageNumber || null,
            bookmarked: Boolean(pageNewer.bookmarked),
            strokes: mergeEntityListById(lp.strokes, rp.strokes, deletedStrokeIds),
            shapes: mergeEntityListById(lp.shapes, rp.shapes, deletedShapeIds),
            textBoxes: mergeEntityListById(lp.textBoxes, rp.textBoxes, deletedTextBoxIds),
            images: mergeEntityListById(lp.images, rp.images, deletedImageIds),
            stickers: mergeEntityListById(lp.stickers, rp.stickers, deletedStickerIds),
            tapes: mergeEntityListById(lp.tapes, rp.tapes, deletedTapeIds),
            deletedStrokeIds,
            deletedShapeIds,
            deletedTextBoxIds,
            deletedImageIds,
            deletedStickerIds,
            deletedTapeIds,
            updatedAt: Math.max(Number(lp.updatedAt) || 0, Number(rp.updatedAt) || 0),
        };
    }).sort((a, b) => (a.pageIndex || 0) - (b.pageIndex || 0));

    return {
        ...newer,
        coverStyleId: newer.coverStyleId || localDoc.coverStyleId || remoteDoc.coverStyleId || 'forest',
        pages: mergedPages,
        deleted: Boolean(localDoc.deleted || remoteDoc.deleted),
        updatedAt: Math.max(localTs, remoteTs),
    };
}

export function normalizeHefterAccessConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const mode = ['none', 'selected', 'all'].includes(src.mode) ? src.mode : 'none';
    const enabledUids = Array.isArray(src.enabledUids)
        ? Array.from(new Set(src.enabledUids.map((u) => String(u || '').trim()).filter(Boolean)))
        : [];
    return {
        mode,
        enabledUids,
        updatedAt: src.updatedAt || null,
    };
}

export function resolveHefterAccess(accessConfig, { uid = '' } = {}) {
    const cfg = normalizeHefterAccessConfig(accessConfig);
    if (cfg.mode === 'all') return Boolean(uid);
    if (cfg.mode === 'selected') {
        const cleanUid = String(uid || '').trim();
        return Boolean(cleanUid) && cfg.enabledUids.includes(cleanUid);
    }
    return false;
}

export function createHefterLocalStore(dbName = 'schooly_hefter_v1') {
    const memStore = new Map();
    const hasIdb = typeof indexedDB !== 'undefined';
    let dbPromise = null;

    const getDb = () => {
        if (!hasIdb) return Promise.resolve(null);
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve) => {
            try {
                const req = indexedDB.open(dbName, 1);
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains('kv')) {
                        db.createObjectStore('kv');
                    }
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => resolve(null);
            } catch (_) {
                resolve(null);
            }
        });
        return dbPromise;
    };

    const getJson = async (key, fallback = null) => {
        if (!key) return fallback;
        const db = await getDb();
        if (!db) {
            return memStore.has(key) ? memStore.get(key) : fallback;
        }
        return new Promise((resolve) => {
            try {
                const tx = db.transaction('kv', 'readonly');
                const req = tx.objectStore('kv').get(key);
                req.onsuccess = () => resolve(req.result !== undefined ? req.result : fallback);
                req.onerror = () => resolve(memStore.has(key) ? memStore.get(key) : fallback);
            } catch (_) {
                resolve(fallback);
            }
        });
    };

    const setJson = async (key, value) => {
        if (!key) return false;
        const clean = JSON.parse(JSON.stringify(value));
        memStore.set(key, clean);
        const db = await getDb();
        if (!db) return true;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction('kv', 'readwrite');
                tx.objectStore('kv').put(clean, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            } catch (_) {
                resolve(false);
            }
        });
    };

    return { getJson, setJson };
}

export function normalizeImageCropFractions(crop = {}, { unit = 'auto' } = {}) {
    const src = crop && typeof crop === 'object' ? crop : {};
    const raw = {
        top: Math.max(0, Number(src.top) || 0),
        right: Math.max(0, Number(src.right) || 0),
        bottom: Math.max(0, Number(src.bottom) || 0),
        left: Math.max(0, Number(src.left) || 0),
    };
    const hasOverFraction = raw.top > 0.45 || raw.right > 0.45 || raw.bottom > 0.45 || raw.left > 0.45;
    const usePercent = unit === 'percent' || (unit !== 'fraction' && hasOverFraction);
    const scale = usePercent ? 100 : 1;
    const clampEdge = (v) => Math.max(0, Math.min(0.45, Math.round((v / scale) * 10000) / 10000));
    return {
        top: clampEdge(raw.top),
        right: clampEdge(raw.right),
        bottom: clampEdge(raw.bottom),
        left: clampEdge(raw.left),
    };
}

