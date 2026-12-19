import { getStroke } from 'perfect-freehand';

export const HEFTER_PAPER_TEMPLATES = [
    { id: 'lined', label: 'Liniert', desc: 'Saubere Schreiblinien mit Rand' },
    { id: 'grid', label: 'Kariert', desc: '5-mm-Mathe-Karomuster' },
    { id: 'millimeter', label: 'Millimeter', desc: 'Feines 10-mm-/2-mm-Technikraster' },
    { id: 'dotted', label: 'Punktraster', desc: 'Dezente Punkte für Skizzen & Text' },
    { id: 'music', label: 'Notenlinien', desc: '5-Linien-Systeme für Musik' },
    { id: 'flashcards', label: 'Lernkarten', desc: 'Frage- & Antwort-Raster zum Lernen' },
    { id: 'cornell', label: 'Cornell', desc: 'Stichwort-Spalte, Notizen & Fazit' },
    { id: 'blank', label: 'Blanko', desc: 'Freies weißes / dunkles Blatt' },
];

export const HEFTER_PAPER_THEMES = [
    { id: 'classic', label: 'Klassik', bg: '#ffffff', ink: '#1f1b16' },
    { id: 'cream', label: 'Elfenbein', bg: '#fbf6ea', ink: '#292118' },
    { id: 'dark', label: 'Nacht', bg: '#161a1d', ink: '#f3efe8' },
];

export const HEFTER_PAGE_ORIENTATIONS = [
    { id: 'portrait', label: 'Hochformat' },
    { id: 'landscape', label: 'Querformat' },
];

export const HEFTER_TRASH_RETENTION_DAYS = 30;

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
        id: 'epilogue',
        label: 'Epilogue',
        shortLabel: 'Epi',
        cssFamily: "'Epilogue', 'Plus Jakarta Sans', system-ui, sans-serif",
        pdfFont: 'helvetica',
        pdfItalic: false,
    },
    {
        id: 'serif',
        label: 'Buchschrift',
        shortLabel: 'Lora',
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

export const HEFTER_COLOR_PALETTES = [
    {
        id: 'classic',
        label: 'Klassik',
        penColors: ['#1f1b16', '#2d694c', '#1d4ed8', '#dc2626', '#d97706', '#7c3aed'],
        highlighterColors: ['#facc15', '#34d399', '#38bdf8', '#f472b6'],
    },
    {
        id: 'pastel',
        label: 'Pastell',
        penColors: ['#334155', '#0f766e', '#6366f1', '#e11d48', '#ea580c', '#9333ea'],
        highlighterColors: ['#fef08a', '#bbf7d0', '#bae6fd', '#fbcfe8'],
    },
    {
        id: 'neon',
        label: 'Leuchtend',
        penColors: ['#0f172a', '#16a34a', '#0284c7', '#ef4444', '#f59e0b', '#a855f7'],
        highlighterColors: ['#fde047', '#4ade80', '#22d3ee', '#f43f5e'],
    },
    {
        id: 'nature',
        label: 'Natur',
        penColors: ['#292524', '#14532d', '#0e7490', '#9a3412', '#b45309', '#4d7c0f'],
        highlighterColors: ['#bef264', '#99f6e4', '#fed7aa', '#fde68a'],
    },
];

export const HEFTER_PEN_STYLES = [
    { id: 'fountain', label: 'Füller', thinning: 0.58, smoothing: 0.62, streamline: 0.56 },
    { id: 'ballpoint', label: 'Kuli', thinning: 0.12, smoothing: 0.52, streamline: 0.48 },
    { id: 'felt', label: 'Filzstift', thinning: 0.24, smoothing: 0.66, streamline: 0.6 },
    { id: 'brush', label: 'Pinsel', thinning: 0.76, smoothing: 0.68, streamline: 0.6 },
];

export const HEFTER_STROKE_PATTERNS = [
    { id: 'solid', label: 'Durchgezogen' },
    { id: 'dashed', label: 'Gestrichelt' },
    { id: 'dotted', label: 'Gepunktet' },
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

export const HEFTER_COVER_EMOJIS = ['', '📐', '🧪', '🧬', '📖', '🌍', '💻', '🎨', '🎵', '⚖️', '🏛️', '📝'];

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
    if (tpl === 'millimeter') {
        return {
            supportsSnap: true,
            stepY: 20,
            offsetY: 0,
            stepX: 20,
            marginX: 20,
            defaultFontSize: 17,
            lineHeight: 20,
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
    if (tpl === 'music') {
        return {
            supportsSnap: true,
            stepY: 120,
            offsetY: 72,
            stepX: 0,
            marginX: 60,
            defaultFontSize: 20,
            lineHeight: 30,
        };
    }
    if (tpl === 'flashcards') {
        return {
            supportsSnap: true,
            stepY: 36,
            offsetY: 64,
            stepX: 0,
            marginX: 64,
            defaultFontSize: 20,
            lineHeight: 36,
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
    parentFolderId = '',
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
        parentFolderId: String(parentFolderId || ''),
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

export function getDescendantFolderIds(folders = [], rootFolderId = '') {
    const cleanRoot = String(rootFolderId || '');
    if (!cleanRoot || cleanRoot === 'all') return new Set();
    const result = new Set([cleanRoot]);
    let added = true;
    while (added) {
        added = false;
        for (const fld of (folders || [])) {
            if (!fld || fld.deleted) continue;
            const pid = String(fld.parentFolderId || '');
            if (pid && result.has(pid) && !result.has(fld.id)) {
                result.add(fld.id);
                added = true;
            }
        }
    }
    return result;
}

export function getOrderedHefterFolders(folders = [], subjectId = '') {
    const cleanSub = String(subjectId || '');
    const active = (folders || []).filter((f) => f && !f.deleted && (!cleanSub || cleanSub === '__all__' || f.subjectId === cleanSub));
    const byId = new Map(active.map((f) => [f.id, f]));
    const childrenMap = new Map();
    const roots = [];
    for (const f of active) {
        const pid = String(f.parentFolderId || '');
        if (pid && pid !== f.id && byId.has(pid)) {
            if (!childrenMap.has(pid)) childrenMap.set(pid, []);
            childrenMap.get(pid).push(f);
        } else {
            roots.push(f);
        }
    }
    const sortFn = (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || (a.createdAt || 0) - (b.createdAt || 0);
    roots.sort(sortFn);
    const flat = [];
    const visited = new Set();
    const walk = (node, depth = 0) => {
        if (!node || visited.has(node.id) || depth > 5) return;
        visited.add(node.id);
        flat.push({ ...node, depth });
        const kids = (childrenMap.get(node.id) || []).slice().sort(sortFn);
        for (const k of kids) walk(k, depth + 1);
    };
    for (const r of roots) walk(r, 0);
    return flat;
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

export function resolvePageDimensions(orientation = 'portrait') {
    if (orientation === 'landscape') {
        return { width: A4_PAGE_HEIGHT, height: A4_PAGE_WIDTH };
    }
    return { width: A4_PAGE_WIDTH, height: A4_PAGE_HEIGHT };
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
    pdfSourceAssetId = null,
    pdfSourceName = '',
    pdfPageNumber = null,
    pdfHiRes = false,
    paperTheme = '',
    orientation = '',
    bookmarked = false,
    outlineTitle = '',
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
        pdfSourceAssetId: pdfSourceAssetId || null,
        pdfSourceName: pdfSourceName ? String(pdfSourceName) : '',
        pdfPageNumber: Number.isFinite(Number(pdfPageNumber)) && Number(pdfPageNumber) > 0 ? Number(pdfPageNumber) : null,
        pdfHiRes: Boolean(pdfHiRes),
        ...(HEFTER_PAPER_THEMES.some((t) => t.id === paperTheme) ? { paperTheme } : {}),
        ...(orientation === 'landscape' || orientation === 'portrait' ? { orientation } : {}),
        bookmarked: Boolean(bookmarked),
        outlineTitle: outlineTitle ? String(outlineTitle).trim() : '',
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
    paperTheme = 'classic',
    pageOrientation = 'portrait',
    readingDirection = 'vertical',
    coverStyleId = 'forest',
    coverEmoji = '',
    favorite = false,
    trashed = false,
    trashedAt = null,
    taskId = null,
} = {}) {
    const now = Date.now();
    const validCover = HEFTER_COVER_STYLES.some((c) => c.id === coverStyleId) ? coverStyleId : 'forest';
    const validOrientation = pageOrientation === 'landscape' ? 'landscape' : 'portrait';
    const dims = resolvePageDimensions(validOrientation);
    return {
        id: id || generateHefterId('doc'),
        subjectId: String(subjectId || ''),
        folderId: String(folderId || ''),
        halfYear: String(halfYear || ''),
        title: String(title || 'Unbenanntes Blatt').trim() || 'Unbenanntes Blatt',
        type: type || 'note',
        paperTemplate: HEFTER_PAPER_TEMPLATES.some((t) => t.id === paperTemplate) ? paperTemplate : 'lined',
        paperTheme: HEFTER_PAPER_THEMES.some((t) => t.id === paperTheme) ? paperTheme : 'classic',
        pageOrientation: validOrientation,
        readingDirection: readingDirection === 'horizontal' ? 'horizontal' : 'vertical',
        coverStyleId: validCover,
        coverEmoji: String(coverEmoji || '').trim().slice(0, 8),
        favorite: Boolean(favorite),
        trashed: Boolean(trashed),
        trashedAt: trashed ? (Number(trashedAt) || now) : null,
        taskId: taskId || null,
        pages: [createNotePage({ pageIndex: 0, template: paperTemplate, width: dims.width, height: dims.height })],
        deleted: false,
        createdAt: now,
        updatedAt: now,
    };
}

export function isTrashExpired(doc, now = Date.now(), retentionDays = HEFTER_TRASH_RETENTION_DAYS) {
    if (!doc || !doc.trashed) return false;
    const trashedAt = Number(doc.trashedAt) || 0;
    if (!trashedAt) return false;
    return (now - trashedAt) >= Math.max(1, Number(retentionDays) || 30) * 86400000;
}

export function getTrashDaysRemaining(doc, now = Date.now(), retentionDays = HEFTER_TRASH_RETENTION_DAYS) {
    if (!doc || !doc.trashed) return retentionDays;
    const trashedAt = Number(doc.trashedAt) || now;
    const totalMs = Math.max(1, Number(retentionDays) || 30) * 86400000;
    const remMs = Math.max(0, totalMs - (now - trashedAt));
    return Math.ceil(remMs / 86400000);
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

function splitPolylineByPattern(points, dashLen, gapLen) {
    if (!Array.isArray(points) || points.length === 0) return [];
    if (points.length === 1) return [points];
    const chunks = [];
    let current = [points[0]];
    let drawing = true;
    let remaining = dashLen;

    for (let i = 0; i < points.length - 1; i++) {
        let p0 = points[i];
        const p1 = points[i + 1];
        let segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        while (segLen > 1e-4) {
            if (segLen <= remaining) {
                if (drawing) current.push(p1);
                remaining -= segLen;
                segLen = 0;
            } else {
                const t = remaining / segLen;
                const mid = [
                    p0[0] + (p1[0] - p0[0]) * t,
                    p0[1] + (p1[1] - p0[1]) * t,
                    (p0[2] ?? 0.5) + ((p1[2] ?? 0.5) - (p0[2] ?? 0.5)) * t,
                ];
                if (drawing) {
                    current.push(mid);
                    if (current.length >= 2) chunks.push(current);
                    current = [];
                } else {
                    current = [mid];
                }
                drawing = !drawing;
                remaining = drawing ? dashLen : gapLen;
                p0 = mid;
                segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
            }
        }
    }
    if (drawing && current.length >= 2) chunks.push(current);
    return chunks;
}

function sampleDotsAlongPolyline(points, stepLen) {
    if (!Array.isArray(points) || points.length === 0) return [];
    const dots = [points[0]];
    let nextDist = stepLen;
    let accum = 0;
    for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
        while (accum + segLen >= nextDist && segLen > 1e-4) {
            const t = (nextDist - accum) / segLen;
            dots.push([
                a[0] + (b[0] - a[0]) * t,
                a[1] + (b[1] - a[1]) * t,
                (a[2] ?? 0.5) + ((b[2] ?? 0.5) - (a[2] ?? 0.5)) * t,
            ]);
            nextDist += stepLen;
        }
        accum += segLen;
    }
    return dots;
}

export function getPerfectInkPath(points, {
    tool = 'pen',
    penStyle = 'fountain',
    strokePattern = 'solid',
    size = 4.2,
    simulatePressure = false,
} = {}) {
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
    const penSize = Math.max(1.5, Number(size) || 4.2);
    if (strokePattern === 'dotted') {
        const r = Math.max(1.2, penSize * 0.52);
        const step = Math.max(7.5, penSize * 2.35);
        const dots = sampleDotsAlongPolyline(points, step);
        return dots.map((pt) => {
            const cx = pt[0];
            const cy = pt[1];
            const pScale = simulatePressure ? (0.72 + (Number(pt[2]) || 0.5) * 0.56) : 1;
            const dr = r * pScale;
            return `M ${(cx - dr).toFixed(2)} ${cy.toFixed(2)} A ${dr.toFixed(2)} ${dr.toFixed(2)} 0 1 0 ${(cx + dr).toFixed(2)} ${cy.toFixed(2)} A ${dr.toFixed(2)} ${dr.toFixed(2)} 0 1 0 ${(cx - dr).toFixed(2)} ${cy.toFixed(2)} Z`;
        }).join(' ');
    }
    const styleSpec = HEFTER_PEN_STYLES.find((s) => s.id === penStyle) || HEFTER_PEN_STYLES[0];
    const effectiveSimulate = penStyle === 'ballpoint' ? false : Boolean(simulatePressure);
    const strokeOpts = {
        size: penSize,
        thinning: styleSpec.thinning,
        smoothing: styleSpec.smoothing,
        streamline: styleSpec.streamline,
        easing: (t) => Math.sin((t * Math.PI) / 2),
        simulatePressure: effectiveSimulate,
        start: { cap: true, taper: 0 },
        end: { cap: true, taper: 0 },
    };
    if (strokePattern === 'dashed') {
        const dashLen = Math.max(11, penSize * 3.4);
        const gapLen = Math.max(7, penSize * 2.1);
        const chunks = splitPolylineByPattern(points, dashLen, gapLen);
        return chunks
            .map((chunk) => getSvgPathFromStroke(getStroke(chunk, strokeOpts)))
            .filter(Boolean)
            .join(' ');
    }
    const outline = getStroke(points, strokeOpts);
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

function simplifyPolylineRdp(points, epsilon = 12) {
    if (!Array.isArray(points) || points.length <= 2) return points || [];
    const first = points[0];
    const last = points[points.length - 1];
    let maxDistSq = 0;
    let maxIdx = 0;
    for (let i = 1; i < points.length - 1; i++) {
        const dSq = pointToSegmentDistSq(points[i][0], points[i][1], first[0], first[1], last[0], last[1]);
        if (dSq > maxDistSq) {
            maxDistSq = dSq;
            maxIdx = i;
        }
    }
    if (maxDistSq > epsilon * epsilon) {
        const left = simplifyPolylineRdp(points.slice(0, maxIdx + 1), epsilon);
        const right = simplifyPolylineRdp(points.slice(maxIdx), epsilon);
        return left.slice(0, -1).concat(right);
    }
    return [first, last];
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

    // 2. Geschlossene Form (Dreieck / Rechteck / Ellipse) wenn Start und Ende nah beieinander liegen
    if (endDist <= Math.max(42, span * 0.28) && w >= 24 && h >= 24) {
        const cx = minX + w / 2;
        const cy = minY + h / 2;
        const rx = w / 2;
        const ry = h / 2;
        let ellipseErrSum = 0;
        let rectErrSum = 0;
        let triErrSum = 0;
        const triTopX = minX + w / 2;
        const triTopY = minY;
        const triRightX = maxX;
        const triRightY = maxY;
        const triLeftX = minX;
        const triLeftY = maxY;
        const triScale = Math.max(1, Math.min(w, h) / 2);

        for (const [px, py] of points) {
            const normR = Math.hypot((px - cx) / Math.max(1, rx), (py - cy) / Math.max(1, ry));
            ellipseErrSum += Math.abs(normR - 1);

            const edgeDist = Math.min(
                Math.abs(px - minX),
                Math.abs(px - maxX),
                Math.abs(py - minY),
                Math.abs(py - maxY)
            );
            rectErrSum += edgeDist / triScale;

            const dTriSq = Math.min(
                pointToSegmentDistSq(px, py, triTopX, triTopY, triRightX, triRightY),
                pointToSegmentDistSq(px, py, triRightX, triRightY, triLeftX, triLeftY),
                pointToSegmentDistSq(px, py, triLeftX, triLeftY, triTopX, triTopY)
            );
            triErrSum += Math.sqrt(dTriSq) / triScale;
        }

        const avgEllipseErr = ellipseErrSum / points.length;
        const avgRectErr = rectErrSum / points.length;
        const avgTriErr = triErrSum / points.length;

        const simplified = simplifyPolylineRdp(points, Math.max(10, span * 0.08));
        const closedVertexCount = simplified.length >= 2 && Math.hypot(
            simplified[0][0] - simplified[simplified.length - 1][0],
            simplified[0][1] - simplified[simplified.length - 1][1]
        ) <= Math.max(36, span * 0.22)
            ? simplified.length - 1
            : simplified.length;

        if ((closedVertexCount === 3 || avgTriErr < 0.24) && avgTriErr < avgRectErr && avgTriErr < avgEllipseErr) {
            return { kind: 'triangle', x1: Math.round(minX), y1: Math.round(minY), x2: Math.round(maxX), y2: Math.round(maxY) };
        }
        if (avgEllipseErr < 0.24 && avgEllipseErr <= avgRectErr + 0.02) {
            return { kind: 'ellipse', x1: Math.round(minX), y1: Math.round(minY), x2: Math.round(maxX), y2: Math.round(maxY) };
        }
        if (avgRectErr < 0.24) {
            return { kind: 'rect', x1: Math.round(minX), y1: Math.round(minY), x2: Math.round(maxX), y2: Math.round(maxY) };
        }
    }
    return null;
}

export function snapShapeEndpointsToPage(shape, page, snapRadius = 18) {
    if (!shape || !page || (shape.kind !== 'line' && shape.kind !== 'arrow')) return shape;
    const anchors = [];
    for (const sh of (page.shapes || [])) {
        if (!sh || sh.id === shape.id) continue;
        if (sh.kind === 'line' || sh.kind === 'arrow') {
            anchors.push([Number(sh.x1) || 0, Number(sh.y1) || 0]);
            anchors.push([Number(sh.x2) || 0, Number(sh.y2) || 0]);
        } else {
            const minX = Math.min(Number(sh.x1) || 0, Number(sh.x2) || 0);
            const maxX = Math.max(Number(sh.x1) || 0, Number(sh.x2) || 0);
            const minY = Math.min(Number(sh.y1) || 0, Number(sh.y2) || 0);
            const maxY = Math.max(Number(sh.y1) || 0, Number(sh.y2) || 0);
            anchors.push([minX, minY], [maxX, minY], [maxX, maxY], [minX, maxY]);
        }
    }
    for (const st of (page.strokes || [])) {
        const pts = st?.points;
        if (!Array.isArray(pts) || pts.length === 0) continue;
        anchors.push([pts[0][0], pts[0][1]]);
        if (pts.length > 1) anchors.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
    }
    if (anchors.length === 0) return shape;

    const rSq = snapRadius * snapRadius;
    const snapPt = (x, y) => {
        let best = null;
        let bestDistSq = rSq;
        for (const [ax, ay] of anchors) {
            const dSq = (ax - x) * (ax - x) + (ay - y) * (ay - y);
            if (dSq <= bestDistSq) {
                bestDistSq = dSq;
                best = [Math.round(ax), Math.round(ay)];
            }
        }
        return best || [x, y];
    };
    const [nx1, ny1] = snapPt(shape.x1, shape.y1);
    const [nx2, ny2] = snapPt(shape.x2, shape.y2);
    return { ...shape, x1: nx1, y1: ny1, x2: nx2, y2: ny2 };
}

export function snapRulerAngle(angleDeg = 0, step = 15, tolerance = 3.5) {
    let norm = ((Number(angleDeg) || 0) % 360 + 360) % 360;
    if (norm > 180) norm -= 360;
    const nearest = Math.round(norm / step) * step;
    if (Math.abs(norm - nearest) <= tolerance) {
        return nearest === -180 ? 180 : nearest;
    }
    return Math.round(norm * 10) / 10;
}

export function projectPointOntoRulerEdge(x, y, ruler = {}) {
    const cx = Number(ruler.cx) || 500;
    const cy = Number(ruler.cy) || 500;
    const angleDeg = Number(ruler.angleDeg) || 0;
    const length = Math.max(120, Number(ruler.length) || 540);
    const thickness = Math.max(24, Number(ruler.thickness) || 88);
    const snapDistance = Math.max(12, Number(ruler.snapDistance) || 34);
    const mode = ruler.mode === 'setsquare' ? 'setsquare' : 'ruler';

    const rad = (angleDeg * Math.PI) / 180;
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const nx = -uy;
    const ny = ux;

    const rx = x - cx;
    const ry = y - cy;
    const along = rx * ux + ry * uy;
    const perp = rx * nx + ry * ny;

    if (Math.abs(along) > length / 2 + 24) {
        return { snapped: false, x, y, distance: Infinity, edge: null };
    }

    const edges = mode === 'setsquare'
        ? [
            { name: 'hypotenuse', offset: 0 },
            { name: 'bottom', offset: thickness },
        ]
        : [
            { name: 'top', offset: -thickness / 2 },
            { name: 'bottom', offset: thickness / 2 },
        ];

    let bestEdge = edges[0];
    let bestDist = Math.abs(perp - edges[0].offset);
    for (let i = 1; i < edges.length; i++) {
        const d = Math.abs(perp - edges[i].offset);
        if (d < bestDist) {
            bestDist = d;
            bestEdge = edges[i];
        }
    }

    if (bestDist <= snapDistance) {
        return {
            snapped: true,
            x: cx + along * ux + bestEdge.offset * nx,
            y: cy + along * uy + bestEdge.offset * ny,
            distance: bestDist,
            edge: bestEdge.name,
        };
    }
    return { snapped: false, x, y, distance: bestDist, edge: null };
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

export function splitStrokeAtPoint(stroke, x, y, eraserRadius = 16, idFactory = () => generateHefterId('st')) {
    if (!stroke || !Array.isArray(stroke.points) || stroke.points.length === 0) {
        return { hit: false, survivingStrokes: stroke ? [stroke] : [], removedStrokeId: null };
    }
    if (!hitTestStroke(stroke, x, y, eraserRadius)) {
        return { hit: false, survivingStrokes: [stroke], removedStrokeId: null };
    }
    const pts = stroke.points;
    if (pts.length === 1) {
        return { hit: true, survivingStrokes: [], removedStrokeId: stroke.id };
    }

    const halfStroke = (Number(stroke.width) || 4) / 2;
    const r = Math.max(4, Number(eraserRadius) || 16) + halfStroke;
    const rSq = r * r;

    const lerpPt = (a, b, t) => [
        Math.round((a[0] + (b[0] - a[0]) * t) * 10) / 10,
        Math.round((a[1] + (b[1] - a[1]) * t) * 10) / 10,
        Math.round(((a[2] ?? 0.5) + ((b[2] ?? 0.5) - (a[2] ?? 0.5)) * t) * 1000) / 1000,
    ];
    const isInside = (p) => {
        const dx = p[0] - x;
        const dy = p[1] - y;
        return dx * dx + dy * dy <= rSq;
    };

    const runs = [];
    let current = [];
    const flushRun = () => {
        if (current.length >= 2) {
            let runLen = 0;
            for (let k = 1; k < current.length; k++) {
                runLen += Math.hypot(current[k][0] - current[k - 1][0], current[k][1] - current[k - 1][1]);
            }
            if (runLen >= 2.5) runs.push(current);
        }
        current = [];
    };

    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const fx = a[0] - x;
        const fy = a[1] - y;
        const lenSq = dx * dx + dy * dy;

        if (lenSq < 1e-6) {
            if (!isInside(a) && current.length === 0) current.push(a);
            continue;
        }

        const bCoef = 2 * (fx * dx + fy * dy);
        const cCoef = fx * fx + fy * fy - rSq;
        const disc = bCoef * bCoef - 4 * lenSq * cCoef;

        if (disc <= 0) {
            if (current.length === 0) current.push(a);
            current.push(b);
            continue;
        }

        const sqrtD = Math.sqrt(disc);
        const t1 = (-bCoef - sqrtD) / (2 * lenSq);
        const t2 = (-bCoef + sqrtD) / (2 * lenSq);

        if (t2 <= 0 || t1 >= 1) {
            if (current.length === 0) current.push(a);
            current.push(b);
            continue;
        }

        if (t1 > 0) {
            if (current.length === 0) current.push(a);
            current.push(lerpPt(a, b, t1));
            flushRun();
        } else {
            flushRun();
        }

        if (t2 < 1) {
            current = [lerpPt(a, b, t2), b];
        }
    }
    flushRun();

    const now = Date.now();
    const survivingStrokes = runs.map((subPts) => ({
        ...stroke,
        id: idFactory(),
        points: subPts,
        pathData: getPerfectInkPath(subPts, {
            tool: stroke.tool === 'highlighter' ? 'highlighter' : 'pen',
            penStyle: stroke.penStyle || 'fountain',
            strokePattern: stroke.strokePattern || 'solid',
            size: Number(stroke.width) || (stroke.tool === 'highlighter' ? 24 : 4.4),
            simulatePressure: Boolean(stroke.simulatePressure),
        }),
        updatedAt: now,
    }));

    return {
        hit: true,
        survivingStrokes,
        removedStrokeId: stroke.id,
    };
}

export function detectScribbleEraseGesture(points = []) {
    if (!Array.isArray(points) || points.length < 10) return false;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let totalLen = 0;
    for (let i = 0; i < points.length; i++) {
        const [px, py] = points[i];
        if (px < minX) minX = px;
        if (py < minY) minY = py;
        if (px > maxX) maxX = px;
        if (py > maxY) maxY = py;
        if (i > 0) totalLen += Math.hypot(px - points[i - 1][0], py - points[i - 1][1]);
    }
    const w = maxX - minX;
    const h = maxY - minY;
    const diag = Math.hypot(w, h);
    if (diag < 26 || diag > 420 || totalLen < 110) return false;
    if (totalLen / Math.max(26, diag) < 2.25) return false;

    const anchors = [points[0]];
    for (let i = 1; i < points.length; i++) {
        const last = anchors[anchors.length - 1];
        if (Math.hypot(points[i][0] - last[0], points[i][1] - last[1]) >= 8) {
            anchors.push(points[i]);
        }
    }
    if (anchors.length < 5) return false;

    let reversals = 0;
    for (let i = 1; i < anchors.length - 1; i++) {
        const v1x = anchors[i][0] - anchors[i - 1][0];
        const v1y = anchors[i][1] - anchors[i - 1][1];
        const v2x = anchors[i + 1][0] - anchors[i][0];
        const v2y = anchors[i + 1][1] - anchors[i][1];
        const l1 = Math.hypot(v1x, v1y);
        const l2 = Math.hypot(v2x, v2y);
        if (l1 < 5 || l2 < 5) continue;
        const cos = (v1x * v2x + v1y * v2y) / (l1 * l2);
        if (cos <= -0.25) reversals++;
    }
    return reversals >= 3;
}

export function findStrokesHitByPolyline(strokes = [], polyline = [], radius = 14) {
    if (!Array.isArray(strokes) || !Array.isArray(polyline) || polyline.length === 0) return [];
    const hitIds = [];
    const stride = Math.max(1, Math.floor(polyline.length / 36));
    for (const st of strokes) {
        if (!st?.id) continue;
        let hit = false;
        for (let i = 0; i < polyline.length; i += stride) {
            if (hitTestStroke(st, polyline[i][0], polyline[i][1], radius)) {
                hit = true;
                break;
            }
        }
        if (!hit && polyline.length > 1) {
            const last = polyline[polyline.length - 1];
            hit = hitTestStroke(st, last[0], last[1], radius);
        }
        if (hit) hitIds.push(st.id);
    }
    return hitIds;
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
            strokePattern: st.strokePattern || 'solid',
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

export function captureLassoSelectionSnapshot(page, sel) {
    if (!page || !sel) return null;
    const sSet = new Set(sel.strokeIds || []);
    const shSet = new Set(sel.shapeIds || []);
    const tbSet = new Set(sel.textBoxIds || []);
    const imgSet = new Set(sel.imageIds || []);
    const stkSet = new Set(sel.stickerIds || []);
    const tpSet = new Set(sel.tapeIds || []);
    return {
        strokes: (page.strokes || [])
            .filter((s) => sSet.has(s.id))
            .map((s) => ({ id: s.id, width: Number(s.width) || 4.4, points: (s.points || []).map((pt) => [pt[0], pt[1], pt[2] ?? 0.5]) })),
        shapes: (page.shapes || [])
            .filter((sh) => shSet.has(sh.id))
            .map((sh) => ({ id: sh.id, x1: Number(sh.x1) || 0, y1: Number(sh.y1) || 0, x2: Number(sh.x2) || 0, y2: Number(sh.y2) || 0 })),
        textBoxes: (page.textBoxes || [])
            .filter((tb) => tbSet.has(tb.id))
            .map((tb) => ({ id: tb.id, x: Number(tb.x) || 0, y: Number(tb.y) || 0, w: Number(tb.w) || 260, h: Number(tb.h) || 54, fontSize: Number(tb.fontSize) || 22 })),
        images: (page.images || [])
            .filter((im) => imgSet.has(im.id))
            .map((im) => ({ id: im.id, x: Number(im.x) || 0, y: Number(im.y) || 0, w: Number(im.w) || 240, h: Number(im.h) || 180, rotation: Number(im.rotation) || 0 })),
        stickers: (page.stickers || [])
            .filter((st) => stkSet.has(st.id))
            .map((st) => ({ id: st.id, x: Number(st.x) || 0, y: Number(st.y) || 0, w: Number(st.w) || 160, h: Number(st.h) || 100 })),
        tapes: (page.tapes || [])
            .filter((tp) => tpSet.has(tp.id))
            .map((tp) => ({ id: tp.id, x: Number(tp.x) || 0, y: Number(tp.y) || 0, w: Number(tp.w) || 160, h: Number(tp.h) || 38 })),
    };
}

export function transformLassoSelectionOnPage(page, sel, {
    centerX = 0,
    centerY = 0,
    scaleX = 1,
    scaleY = 1,
    angleRad = 0,
    initialSnapshot = null,
} = {}) {
    if (!page || !sel) return;
    const snap = initialSnapshot || captureLassoSelectionSnapshot(page, sel);
    if (!snap) return;
    const now = Date.now();
    const sx = Math.max(0.25, Math.min(4, Number(scaleX) || 1));
    const sy = Math.max(0.25, Math.min(4, Number(scaleY) || 1));
    const uniformScale = (sx + sy) / 2;
    const cos = Math.cos(Number(angleRad) || 0);
    const sin = Math.sin(Number(angleRad) || 0);
    const rotDegDelta = ((Number(angleRad) || 0) * 180) / Math.PI;

    const mapPt = (px, py) => {
        const dx = (px - centerX) * sx;
        const dy = (py - centerY) * sy;
        return [
            centerX + dx * cos - dy * sin,
            centerY + dx * sin + dy * cos,
        ];
    };

    const strokeSnapMap = new Map(snap.strokes.map((s) => [s.id, s]));
    for (const st of (page.strokes || [])) {
        const base = strokeSnapMap.get(st.id);
        if (!base) continue;
        st.points = base.points.map((pt) => {
            const [nx, ny] = mapPt(pt[0], pt[1]);
            return [Math.round(nx * 10) / 10, Math.round(ny * 10) / 10, pt[2] ?? 0.5];
        });
        st.width = Math.max(1.2, Math.round(base.width * uniformScale * 10) / 10);
        st.pathData = getPerfectInkPath(st.points, {
            tool: st.tool === 'highlighter' ? 'highlighter' : 'pen',
            penStyle: st.penStyle || 'fountain',
            strokePattern: st.strokePattern || 'solid',
            size: st.width,
            simulatePressure: Boolean(st.simulatePressure),
        });
        st.updatedAt = now;
    }

    const shapeSnapMap = new Map(snap.shapes.map((s) => [s.id, s]));
    for (const sh of (page.shapes || [])) {
        const base = shapeSnapMap.get(sh.id);
        if (!base) continue;
        const [nx1, ny1] = mapPt(base.x1, base.y1);
        const [nx2, ny2] = mapPt(base.x2, base.y2);
        sh.x1 = Math.round(nx1);
        sh.y1 = Math.round(ny1);
        sh.x2 = Math.round(nx2);
        sh.y2 = Math.round(ny2);
        sh.updatedAt = now;
    }

    const mapBoxes = (arr, snapArr, extraFn = null) => {
        const mapById = new Map(snapArr.map((b) => [b.id, b]));
        for (const item of (arr || [])) {
            const base = mapById.get(item.id);
            if (!base) continue;
            const bcx = base.x + base.w / 2;
            const bcy = base.y + base.h / 2;
            const [ncx, ncy] = mapPt(bcx, bcy);
            const nextW = Math.max(24, Math.round(base.w * sx));
            const nextH = Math.max(20, Math.round(base.h * sy));
            item.x = Math.round(ncx - nextW / 2);
            item.y = Math.round(ncy - nextH / 2);
            item.w = nextW;
            item.h = nextH;
            if (extraFn) extraFn(item, base);
            item.updatedAt = now;
        }
    };

    mapBoxes(page.textBoxes, snap.textBoxes, (tb, base) => {
        tb.fontSize = Math.max(10, Math.min(72, Math.round((base.fontSize || 22) * uniformScale)));
    });
    mapBoxes(page.images, snap.images, (img, base) => {
        if (Math.abs(rotDegDelta) > 0.5) {
            img.rotation = Math.round(((base.rotation || 0) + rotDegDelta) % 360);
        }
    });
    mapBoxes(page.stickers, snap.stickers);
    mapBoxes(page.tapes, snap.tapes);
}

export function reorderEntityInPageList(list = [], itemId = '', direction = 'front') {
    const arr = Array.isArray(list) ? [...list] : [];
    const idx = arr.findIndex((item) => item && item.id === itemId);
    if (idx < 0 || arr.length <= 1) return arr;
    const [target] = arr.splice(idx, 1);
    const updatedTarget = { ...target, updatedAt: Date.now() };
    if (direction === 'back') {
        arr.unshift(updatedTarget);
    } else if (direction === 'backward') {
        arr.splice(Math.max(0, idx - 1), 0, updatedTarget);
    } else if (direction === 'forward') {
        arr.splice(Math.min(arr.length, idx + 1), 0, updatedTarget);
    } else {
        arr.push(updatedTarget);
    }
    return arr.map((item, i) => ({ ...item, zIndex: i + 1 }));
}

// =========================================================================
// DELTA-BASIERTES UNDO / REDO (O(1) Speicher pro Strich statt Full-Snapshot)
// =========================================================================
function cloneSafe(value) {
    if (typeof structuredClone === 'function') {
        try {
            return structuredClone(value);
        } catch (_) {}
    }
    return JSON.parse(JSON.stringify(value));
}

export function snapshotPageState(page) {
    if (!page) return null;
    const clone = cloneSafe(page);
    if (Array.isArray(clone.strokes)) {
        clone.strokes = clone.strokes.map((st) => {
            if (!st || !st.pathData) return st;
            const copy = { ...st };
            delete copy.pathData;
            return copy;
        });
    }
    return clone;
}

export function hydratePageInkPaths(page) {
    if (!page || !Array.isArray(page.strokes)) return page;
    for (const st of page.strokes) {
        if (!st || st.pathData || !Array.isArray(st.points)) continue;
        st.pathData = getPerfectInkPath(st.points, {
            tool: st.tool === 'highlighter' ? 'highlighter' : 'pen',
            penStyle: st.penStyle || 'fountain',
            strokePattern: st.strokePattern || 'solid',
            size: Number(st.width) || (st.tool === 'highlighter' ? 24 : 4.4),
            simulatePressure: Boolean(st.simulatePressure),
        });
    }
    return page;
}

export function createPageDeltaCommand(pageId, beforeSnap, afterSnap) {
    if (!pageId || !beforeSnap || !afterSnap) return null;
    return {
        kind: 'page',
        pageId,
        before: beforeSnap,
        after: afterSnap,
    };
}

export function createStructureDeltaCommand(beforePages = [], afterPages = []) {
    return {
        kind: 'structure',
        before: (beforePages || []).map((p) => snapshotPageState(p)),
        after: (afterPages || []).map((p) => snapshotPageState(p)),
    };
}

export function applyDeltaCommand(notebook, command, direction = 'undo') {
    if (!notebook || !command) return { applied: false, changedPageIds: [] };
    const isUndo = direction !== 'redo';
    if (command.kind === 'page') {
        const payload = isUndo ? command.before : command.after;
        if (!payload) return { applied: false, changedPageIds: [] };
        const idx = (notebook.pages || []).findIndex((p) => p && p.id === command.pageId);
        if (idx < 0) return { applied: false, changedPageIds: [] };
        const hydrated = hydratePageInkPaths(cloneSafe(payload));
        notebook.pages.splice(idx, 1, hydrated);
        notebook.updatedAt = Date.now();
        return { applied: true, changedPageIds: [command.pageId] };
    }
    if (command.kind === 'structure') {
        const pagesSnap = isUndo ? command.before : command.after;
        if (!Array.isArray(pagesSnap)) return { applied: false, changedPageIds: [] };
        const nextPages = pagesSnap.map((p) => hydratePageInkPaths(cloneSafe(p)));
        notebook.pages = normalizePageIndices(nextPages);
        notebook.updatedAt = Date.now();
        return { applied: true, changedPageIds: notebook.pages.map((p) => p.id) };
    }
    return { applied: false, changedPageIds: [] };
}

// =========================================================================
// DOKUMENT-SCANNER: 4-ECKEN-PERSPEKTIVE & SCHATTEN-NORMALISIERUNG
// =========================================================================
export function getDefaultScanCorners() {
    return {
        tl: { x: 0.05, y: 0.05 },
        tr: { x: 0.95, y: 0.05 },
        br: { x: 0.95, y: 0.95 },
        bl: { x: 0.05, y: 0.95 },
    };
}

export function clampScanCorners(corners = {}) {
    const def = getDefaultScanCorners();
    const clampPt = (pt, fallback) => ({
        x: Math.max(0, Math.min(1, Number.isFinite(Number(pt?.x)) ? Number(pt.x) : fallback.x)),
        y: Math.max(0, Math.min(1, Number.isFinite(Number(pt?.y)) ? Number(pt.y) : fallback.y)),
    });
    return {
        tl: clampPt(corners.tl, def.tl),
        tr: clampPt(corners.tr, def.tr),
        br: clampPt(corners.br, def.br),
        bl: clampPt(corners.bl, def.bl),
    };
}

/**
 * Berechnet 3x3-Homographiematrix H, die srcPts[i] -> dstPts[i] abbildet (4 Punktpaare).
 */
export function computeHomographyMatrix(srcPts, dstPts) {
    if (!Array.isArray(srcPts) || !Array.isArray(dstPts) || srcPts.length !== 4 || dstPts.length !== 4) {
        return null;
    }
    const A = [];
    const b = [];
    for (let i = 0; i < 4; i++) {
        const [xs, ys] = srcPts[i];
        const [xd, yd] = dstPts[i];
        A.push([xs, ys, 1, 0, 0, 0, -xd * xs, -xd * ys]);
        b.push(xd);
        A.push([0, 0, 0, xs, ys, 1, -yd * xs, -yd * ys]);
        b.push(yd);
    }

    // Gauß-Elimination mit Spaltenpivotisierung (8x8)
    for (let col = 0; col < 8; col++) {
        let pivotRow = col;
        let maxVal = Math.abs(A[col][col]);
        for (let r = col + 1; r < 8; r++) {
            const v = Math.abs(A[r][col]);
            if (v > maxVal) {
                maxVal = v;
                pivotRow = r;
            }
        }
        if (maxVal < 1e-10) return null;
        if (pivotRow !== col) {
            [A[col], A[pivotRow]] = [A[pivotRow], A[col]];
            [b[col], b[pivotRow]] = [b[pivotRow], b[col]];
        }
        const pivot = A[col][col];
        for (let r = col + 1; r < 8; r++) {
            const factor = A[r][col] / pivot;
            if (!factor) continue;
            for (let c = col; c < 8; c++) {
                A[r][c] -= factor * A[col][c];
            }
            b[r] -= factor * b[col];
        }
    }

    const h = new Array(8).fill(0);
    for (let r = 7; r >= 0; r--) {
        let sum = b[r];
        for (let c = r + 1; c < 8; c++) {
            sum -= A[r][c] * h[c];
        }
        h[r] = sum / A[r][r];
    }
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function applyHomography(H, x, y) {
    const w = H[6] * x + H[7] * y + H[8];
    const safeW = Math.abs(w) < 1e-7 ? 1e-7 : w;
    return [
        (H[0] * x + H[1] * y + H[2]) / safeW,
        (H[3] * x + H[4] * y + H[5]) / safeW,
    ];
}

export function warpImageDataPerspective(srcPixels, srcW, srcH, cornersNorm, outW, outH) {
    const c = clampScanCorners(cornersNorm);
    const dstPts = [
        [0, 0],
        [outW - 1, 0],
        [outW - 1, outH - 1],
        [0, outH - 1],
    ];
    const srcPts = [
        [c.tl.x * (srcW - 1), c.tl.y * (srcH - 1)],
        [c.tr.x * (srcW - 1), c.tr.y * (srcH - 1)],
        [c.br.x * (srcW - 1), c.br.y * (srcH - 1)],
        [c.bl.x * (srcW - 1), c.bl.y * (srcH - 1)],
    ];
    // Inverse Homographie: Zielpixel -> Quellkoordinate für lückenloses Bilinear-Sampling
    const Hinv = computeHomographyMatrix(dstPts, srcPts);
    const out = new Uint8ClampedArray(outW * outH * 4);
    if (!Hinv) {
        return out;
    }
    for (let dy = 0; dy < outH; dy++) {
        for (let dx = 0; dx < outW; dx++) {
            const [sx, sy] = applyHomography(Hinv, dx, dy);
            const ix = Math.max(0, Math.min(srcW - 1, sx));
            const iy = Math.max(0, Math.min(srcH - 1, sy));
            const x0 = Math.floor(ix);
            const y0 = Math.floor(iy);
            const x1 = Math.min(srcW - 1, x0 + 1);
            const y1 = Math.min(srcH - 1, y0 + 1);
            const fx = ix - x0;
            const fy = iy - y0;

            const i00 = (y0 * srcW + x0) * 4;
            const i10 = (y0 * srcW + x1) * 4;
            const i01 = (y1 * srcW + x0) * 4;
            const i11 = (y1 * srcW + x1) * 4;
            const oIdx = (dy * outW + dx) * 4;

            for (let ch = 0; ch < 3; ch++) {
                const v0 = srcPixels[i00 + ch] * (1 - fx) + srcPixels[i10 + ch] * fx;
                const v1 = srcPixels[i01 + ch] * (1 - fx) + srcPixels[i11 + ch] * fx;
                out[oIdx + ch] = Math.round(v0 * (1 - fy) + v1 * fy);
            }
            out[oIdx + 3] = 255;
        }
    }
    return out;
}

/**
 * Entfernt ungleichmäßige Handy- und Tischschatten über grobes lokales Weiß-Referenzgitter.
 */
export function normalizeScanIllumination(pixels, width, height) {
    if (!pixels || !pixels.length || width < 8 || height < 8) return pixels;
    const gridCols = Math.min(16, Math.max(4, Math.floor(width / 48)));
    const gridRows = Math.min(16, Math.max(4, Math.floor(height / 48)));
    const cellW = width / gridCols;
    const cellH = height / gridRows;
    const cellMax = new Float32Array(gridCols * gridRows);

    for (let gr = 0; gr < gridRows; gr++) {
        const y0 = Math.floor(gr * cellH);
        const y1 = Math.min(height, Math.ceil((gr + 1) * cellH));
        for (let gc = 0; gc < gridCols; gc++) {
            const x0 = Math.floor(gc * cellW);
            const x1 = Math.min(width, Math.ceil((gc + 1) * cellW));
            const strideY = Math.max(1, Math.floor((y1 - y0) / 8));
            const strideX = Math.max(1, Math.floor((x1 - x0) / 8));
            let top1 = 0;
            let top2 = 0;
            for (let y = y0; y < y1; y += strideY) {
                for (let x = x0; x < x1; x += strideX) {
                    const i = (y * width + x) * 4;
                    const luma = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
                    if (luma > top1) {
                        top2 = top1;
                        top1 = luma;
                    } else if (luma > top2) {
                        top2 = luma;
                    }
                }
            }
            cellMax[gr * gridCols + gc] = Math.max(96, top2 || top1 || 235);
        }
    }

    // Glättung über Nachbarzellen, um harte Schattenkanten abzufangen
    const smoothed = new Float32Array(gridCols * gridRows);
    for (let gr = 0; gr < gridRows; gr++) {
        for (let gc = 0; gc < gridCols; gc++) {
            let sum = 0;
            let cnt = 0;
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const rr = gr + dr;
                    const cc = gc + dc;
                    if (rr >= 0 && rr < gridRows && cc >= 0 && cc < gridCols) {
                        sum += cellMax[rr * gridCols + cc];
                        cnt++;
                    }
                }
            }
            smoothed[gr * gridCols + gc] = Math.max(96, sum / Math.max(1, cnt));
        }
    }

    for (let y = 0; y < height; y++) {
        const fy = Math.max(0, Math.min(gridRows - 1.0001, (y + 0.5) / cellH - 0.5));
        const r0 = Math.floor(fy);
        const r1 = Math.min(gridRows - 1, r0 + 1);
        const tr = fy - r0;
        for (let x = 0; x < width; x++) {
            const fx = Math.max(0, Math.min(gridCols - 1.0001, (x + 0.5) / cellW - 0.5));
            const c0 = Math.floor(fx);
            const c1 = Math.min(gridCols - 1, c0 + 1);
            const tc = fx - c0;

            const bgTop = smoothed[r0 * gridCols + c0] * (1 - tc) + smoothed[r0 * gridCols + c1] * tc;
            const bgBot = smoothed[r1 * gridCols + c0] * (1 - tc) + smoothed[r1 * gridCols + c1] * tc;
            const localWhite = Math.max(96, bgTop * (1 - tr) + bgBot * tr);
            const gain = Math.min(2.2, 248 / localWhite);
            const i = (y * width + x) * 4;
            pixels[i] = Math.min(255, Math.round(pixels[i] * gain));
            pixels[i + 1] = Math.min(255, Math.round(pixels[i + 1] * gain));
            pixels[i + 2] = Math.min(255, Math.round(pixels[i + 2] * gain));
        }
    }
    return pixels;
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

export function mergePageDocs(lp, rp, fallbackIdx = 0) {
    if (!lp) return rp || null;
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
        pageIndex: Number.isFinite(Number(pageNewer.pageIndex)) ? Number(pageNewer.pageIndex) : fallbackIdx,
        backgroundType: ['paper', 'scan', 'pdf'].includes(pageNewer.backgroundType) ? pageNewer.backgroundType : (lp.backgroundType || rp.backgroundType || 'paper'),
        backgroundAssetId: pageNewer.backgroundAssetId || lp.backgroundAssetId || rp.backgroundAssetId || null,
        backgroundDriveFileId: pageNewer.backgroundDriveFileId || lp.backgroundDriveFileId || rp.backgroundDriveFileId || null,
        scanFilter: pageNewer.scanFilter || lp.scanFilter || rp.scanFilter || 'contrast',
        scanRotation: Number.isFinite(Number(pageNewer.scanRotation)) ? Number(pageNewer.scanRotation) : 0,
        pdfSourceAssetId: pageNewer.pdfSourceAssetId || lp.pdfSourceAssetId || rp.pdfSourceAssetId || null,
        pdfSourceName: pageNewer.pdfSourceName || lp.pdfSourceName || rp.pdfSourceName || '',
        pdfPageNumber: pageNewer.pdfPageNumber || lp.pdfPageNumber || rp.pdfPageNumber || null,
        bookmarked: Boolean(pageNewer.bookmarked),
        outlineTitle: pageNewer.outlineTitle !== undefined ? String(pageNewer.outlineTitle || '') : String(lp.outlineTitle || rp.outlineTitle || ''),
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
}

export function mergeNotebookDocs(localDoc, remoteDoc) {
    if (!localDoc) return remoteDoc || null;
    if (!remoteDoc) return localDoc;

    const localTs = Number(localDoc.updatedAt) || 0;
    const remoteTs = Number(remoteDoc.updatedAt) || 0;
    const newer = localTs >= remoteTs ? localDoc : remoteDoc;
    const deletedPageIds = Array.from(new Set([...(localDoc.deletedPageIds || []), ...(remoteDoc.deletedPageIds || [])]));
    const deletedPageSet = new Set(deletedPageIds.map(String));

    const localPages = new Map((localDoc.pages || []).map((p) => [p.id, p]));
    const remotePages = new Map((remoteDoc.pages || []).map((p) => [p.id, p]));
    const allPageIds = Array.from(new Set([
        ...(remoteDoc.pages || []).map((p) => p.id),
        ...(localDoc.pages || []).map((p) => p.id),
    ])).filter((pid) => pid && !deletedPageSet.has(String(pid)));

    const mergedPages = allPageIds.map((pid, idx) => mergePageDocs(localPages.get(pid), remotePages.get(pid), idx))
        .filter(Boolean)
        .sort((a, b) => (a.pageIndex || 0) - (b.pageIndex || 0));

    return {
        ...newer,
        coverStyleId: newer.coverStyleId || localDoc.coverStyleId || remoteDoc.coverStyleId || 'forest',
        coverEmoji: String((newer.coverEmoji !== undefined ? newer.coverEmoji : (localDoc.coverEmoji || remoteDoc.coverEmoji || '')) || '').slice(0, 8),
        paperTheme: newer.paperTheme || localDoc.paperTheme || remoteDoc.paperTheme || 'classic',
        pageOrientation: newer.pageOrientation || localDoc.pageOrientation || remoteDoc.pageOrientation || 'portrait',
        readingDirection: newer.readingDirection || localDoc.readingDirection || remoteDoc.readingDirection || 'vertical',
        favorite: Boolean(newer.favorite),
        trashed: Boolean(newer.trashed),
        trashedAt: newer.trashed ? (Number(newer.trashedAt) || newer.updatedAt || Date.now()) : null,
        deletedPageIds,
        pages: mergedPages,
        deleted: Boolean(localDoc.deleted || remoteDoc.deleted),
        updatedAt: Math.max(localTs, remoteTs),
    };
}

/**
 * Teilt ein Notizbuch für Firestore v2 in ein schlankes Header-Dokument und einzelne
 * Seiten-Dokumente (Subcollection `pages`), sodass auch 100+-Seiten-PDFs unter dem 1-MB-Limit bleiben.
 */
export function stripPageTransientInkPaths(page) {
    if (!page) return null;
    const clean = { ...page };
    clean.strokes = (page.strokes || []).map((st) => {
        if (!st) return st;
        const copy = { ...st };
        delete copy.pathData;
        if (Array.isArray(copy.points)) {
            copy.points = copy.points.map((pt) => [
                Math.round((Number(pt[0]) || 0) * 10) / 10,
                Math.round((Number(pt[1]) || 0) * 10) / 10,
                Math.round((Number(pt[2] ?? 0.5)) * 100) / 100,
            ]);
        }
        return copy;
    });
    return clean;
}

export function splitNotebookForCloud(docItem) {
    if (!docItem) return { headerDoc: null, pageDocs: [] };
    const pages = Array.isArray(docItem.pages) ? docItem.pages : [];
    const headerDoc = { ...docItem };
    delete headerDoc.pages;
    headerDoc.schemaVersion = 2;
    headerDoc.pageOrder = pages.map((p) => p.id);
    headerDoc.pageCount = pages.length;
    headerDoc.firstPageOutlineTitle = pages[0]?.outlineTitle || '';
    headerDoc.hasPdfBackground = pages.some((p) => p?.backgroundType === 'pdf');
    headerDoc.hasScanBackground = pages.some((p) => p?.backgroundType === 'scan');
    headerDoc.hasBookmarks = pages.some((p) => Boolean(p?.bookmarked));

    const pageDocs = pages.map((p, idx) => {
        const cleanPage = stripPageTransientInkPaths(p);
        cleanPage.pageIndex = idx;
        return cleanPage;
    });
    return { headerDoc, pageDocs };
}

export function assembleNotebookFromCloud(headerDoc, remotePages = []) {
    if (!headerDoc) return null;
    const rawPages = Array.isArray(remotePages) && remotePages.length > 0
        ? remotePages
        : (Array.isArray(headerDoc.pages) ? headerDoc.pages : []);
    const order = Array.isArray(headerDoc.pageOrder) ? headerDoc.pageOrder : [];
    const orderRank = new Map(order.map((id, i) => [id, i]));
    const deletedSet = new Set((headerDoc.deletedPageIds || []).map(String));

    const hydratedPages = rawPages
        .filter((p) => p && p.id && !deletedSet.has(String(p.id)))
        .map((p, idx) => {
            const rank = orderRank.has(p.id) ? orderRank.get(p.id) : (Number.isFinite(Number(p.pageIndex)) ? Number(p.pageIndex) : idx);
            return hydratePageInkPaths({ ...p, pageIndex: rank });
        })
        .sort((a, b) => (a.pageIndex || 0) - (b.pageIndex || 0));

    const doc = { ...headerDoc, pages: hydratedPages };
    delete doc.pageOrder;
    return doc;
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

export async function dataUrlToBlobAsync(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string') return null;
    if (typeof fetch === 'function' && typeof Blob !== 'undefined') {
        try {
            const res = await fetch(dataUrl);
            return await res.blob();
        } catch (_) {}
    }
    const comma = dataUrl.indexOf(',');
    if (comma < 0 || typeof Blob === 'undefined') return null;
    const header = dataUrl.slice(0, comma);
    const b64 = dataUrl.slice(comma + 1);
    const mimeMatch = header.match(/data:([^;]+);base64/i);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    let bytes;
    if (typeof atob === 'function') {
        const bin = atob(b64);
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } else if (typeof Buffer !== 'undefined') {
        bytes = new Uint8Array(Buffer.from(b64, 'base64'));
    }
    return bytes ? new Blob([bytes], { type: mime }) : null;
}

export function blobToDataUrlAsync(blob) {
    if (!blob) return Promise.resolve('');
    if (typeof blob === 'string') return Promise.resolve(blob);
    if (typeof FileReader !== 'undefined') {
        return new Promise((resolve) => {
            try {
                const reader = new FileReader();
                reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
                reader.onerror = () => resolve('');
                reader.readAsDataURL(blob);
            } catch (_) {
                resolve('');
            }
        });
    }
    if (typeof blob.arrayBuffer === 'function' && typeof Buffer !== 'undefined') {
        return blob.arrayBuffer().then((buf) => `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(buf).toString('base64')}`);
    }
    return Promise.resolve('');
}

export function createHefterLocalStore(dbName = 'schooly_hefter_v1') {
    const memStore = new Map();
    const memBlobStore = new Map();
    const hasIdb = typeof indexedDB !== 'undefined';
    let dbPromise = null;

    const getDb = () => {
        if (!hasIdb) return Promise.resolve(null);
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve) => {
            try {
                const req = indexedDB.open(dbName, 2);
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains('kv')) {
                        db.createObjectStore('kv');
                    }
                    if (!db.objectStoreNames.contains('blobs')) {
                        db.createObjectStore('blobs');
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

    const getBlob = async (key) => {
        if (!key) return null;
        const db = await getDb();
        if (!db) {
            return memBlobStore.has(key) ? memBlobStore.get(key) : null;
        }
        return new Promise((resolve) => {
            try {
                if (!db.objectStoreNames.contains('blobs')) {
                    resolve(memBlobStore.has(key) ? memBlobStore.get(key) : null);
                    return;
                }
                const tx = db.transaction('blobs', 'readonly');
                const req = tx.objectStore('blobs').get(key);
                req.onsuccess = () => resolve(req.result !== undefined ? req.result : (memBlobStore.get(key) || null));
                req.onerror = () => resolve(memBlobStore.has(key) ? memBlobStore.get(key) : null);
            } catch (_) {
                resolve(null);
            }
        });
    };

    const setBlob = async (key, blobOrDataUrl) => {
        if (!key || !blobOrDataUrl) return false;
        let toStore = blobOrDataUrl;
        if (typeof blobOrDataUrl === 'string' && blobOrDataUrl.startsWith('data:')) {
            const converted = await dataUrlToBlobAsync(blobOrDataUrl);
            if (converted) toStore = converted;
        }
        memBlobStore.set(key, toStore);
        const db = await getDb();
        if (!db) return true;
        return new Promise((resolve) => {
            try {
                if (!db.objectStoreNames.contains('blobs')) {
                    resolve(false);
                    return;
                }
                const tx = db.transaction('blobs', 'readwrite');
                tx.objectStore('blobs').put(toStore, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            } catch (_) {
                resolve(false);
            }
        });
    };

    const deleteBlob = async (key) => {
        if (!key) return false;
        memBlobStore.delete(key);
        const db = await getDb();
        if (!db || !db.objectStoreNames.contains('blobs')) return true;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction('blobs', 'readwrite');
                tx.objectStore('blobs').delete(key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            } catch (_) {
                resolve(false);
            }
        });
    };

    const getAssetRecord = async (assetId) => {
        if (!assetId) return null;
        const bin = await getBlob(`asset_${assetId}`);
        if (bin) {
            return {
                assetId,
                blob: typeof Blob !== 'undefined' && bin instanceof Blob ? bin : null,
                dataUrl: typeof bin === 'string' ? bin : '',
            };
        }
        const legacy = await getJson(`hefter_asset:${assetId}`, null);
        if (legacy?.dataUrl || legacy?.blob) {
            return legacy;
        }
        return null;
    };

    return { getJson, setJson, getBlob, setBlob, deleteBlob, getAssetRecord };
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


