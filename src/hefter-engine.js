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
];

export const HEFTER_HIGHLIGHTER_COLORS = [
    { id: 'yellow', label: 'Gelb', value: '#facc15' },
    { id: 'mint', label: 'Grün', value: '#34d399' },
    { id: 'sky', label: 'Blau', value: '#38bdf8' },
    { id: 'rose', label: 'Pink', value: '#f472b6' },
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
    width = A4_PAGE_WIDTH,
    height = A4_PAGE_HEIGHT,
} = {}) {
    return {
        id: id || generateHefterId('pg'),
        pageIndex: Number.isFinite(Number(pageIndex)) ? Number(pageIndex) : 0,
        template: HEFTER_PAPER_TEMPLATES.some((t) => t.id === template) ? template : 'lined',
        backgroundType: backgroundType === 'scan' ? 'scan' : 'paper',
        backgroundAssetId: backgroundAssetId || null,
        backgroundDriveFileId: backgroundDriveFileId || null,
        scanFilter: ['original', 'contrast', 'bw'].includes(scanFilter) ? scanFilter : 'contrast',
        scanRotation: Number(scanRotation) || 0,
        width: Number(width) || A4_PAGE_WIDTH,
        height: Number(height) || A4_PAGE_HEIGHT,
        strokes: [],
        textBoxes: [],
        deletedStrokeIds: [],
        deletedTextBoxIds: [],
        updatedAt: Date.now(),
    };
}

export function applyScanFilterToImageData(data, filterMode = 'contrast') {
    if (!data || !data.length || filterMode === 'original') return data;
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        if (filterMode === 'bw') {
            // Sauberer Dokumenten-Scan: grauen Papier-Schleier aufhellen, Schrift knackig dunkel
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
            // Dokument-Klar: sanfter Weißabgleich + Kontrast-Boost unter Beibehaltung von Farben/Markierungen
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
    taskId = null,
} = {}) {
    const now = Date.now();
    return {
        id: id || generateHefterId('doc'),
        subjectId: String(subjectId || ''),
        folderId: String(folderId || ''),
        halfYear: String(halfYear || ''),
        title: String(title || 'Unbenanntes Blatt').trim() || 'Unbenanntes Blatt',
        type: type || 'note',
        paperTemplate: HEFTER_PAPER_TEMPLATES.some((t) => t.id === paperTemplate) ? paperTemplate : 'lined',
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

export function getPerfectInkPath(points, { tool = 'pen', size = 4.2, simulatePressure = false } = {}) {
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
    const outline = getStroke(points, {
        size: Math.max(1.5, Number(size) || 4.2),
        thinning: 0.55,
        smoothing: 0.55,
        streamline: 0.5,
        simulatePressure,
        start: { cap: true, taper: 0 },
        end: { cap: true, taper: 0 },
    });
    return getSvgPathFromStroke(outline);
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
        const deletedStrokeIds = Array.from(new Set([
            ...(lp.deletedStrokeIds || []),
            ...(rp.deletedStrokeIds || []),
        ]));
        const deletedTextBoxIds = Array.from(new Set([
            ...(lp.deletedTextBoxIds || []),
            ...(rp.deletedTextBoxIds || []),
        ]));

        return {
            ...pageNewer,
            pageIndex: Number.isFinite(Number(pageNewer.pageIndex)) ? Number(pageNewer.pageIndex) : idx,
            backgroundType: pageNewer.backgroundType || lp.backgroundType || rp.backgroundType || 'paper',
            backgroundAssetId: pageNewer.backgroundAssetId || lp.backgroundAssetId || rp.backgroundAssetId || null,
            backgroundDriveFileId: pageNewer.backgroundDriveFileId || lp.backgroundDriveFileId || rp.backgroundDriveFileId || null,
            scanFilter: pageNewer.scanFilter || lp.scanFilter || rp.scanFilter || 'contrast',
            scanRotation: Number.isFinite(Number(pageNewer.scanRotation)) ? Number(pageNewer.scanRotation) : 0,
            strokes: mergeEntityListById(lp.strokes, rp.strokes, deletedStrokeIds),
            textBoxes: mergeEntityListById(lp.textBoxes, rp.textBoxes, deletedTextBoxIds),
            deletedStrokeIds,
            deletedTextBoxIds,
            updatedAt: Math.max(Number(lp.updatedAt) || 0, Number(rp.updatedAt) || 0),
        };
    }).sort((a, b) => (a.pageIndex || 0) - (b.pageIndex || 0));

    return {
        ...newer,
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
