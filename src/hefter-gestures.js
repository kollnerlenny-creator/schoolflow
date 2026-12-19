/**
 * Pure gesture, multi-touch camera arbiter, library full-text search & reusable element
 * geometry for Schooly Digitaler Hefter & app-wide touch navigation.
 * Zero DOM dependencies — deterministically unit-tested via node:test.
 */

import { getDescendantFolderIds } from './hefter-engine.js';

export const HEFTER_MIN_ZOOM = 0.4;
export const HEFTER_MAX_ZOOM = 3.0;
export const SCHOOLY_EDGE_SWIPE_ZONE_PX = 28;

export function clampHefterZoom(z, minZoom = HEFTER_MIN_ZOOM, maxZoom = HEFTER_MAX_ZOOM) {
    const n = Number(z);
    if (!Number.isFinite(n)) return 1.0;
    return Math.min(maxZoom, Math.max(minZoom, Math.round(n * 1000) / 1000));
}

export function distanceBetweenPoints(a, b) {
    if (!a || !b) return 0;
    return Math.hypot((Number(b.clientX) || 0) - (Number(a.clientX) || 0), (Number(b.clientY) || 0) - (Number(a.clientY) || 0));
}

export function midpointBetweenPoints(a, b) {
    if (!a || !b) return { x: 0, y: 0 };
    return {
        x: ((Number(a.clientX) || 0) + (Number(b.clientX) || 0)) / 2,
        y: ((Number(a.clientY) || 0) + (Number(b.clientY) || 0)) / 2,
    };
}

/**
 * Computes GPU-accelerated pinch stage CSS transform & final reconciled zoom/scroll.
 */
export function computePinchStageState({
    startZoom = 1,
    startDist = 100,
    currentDist = 100,
    startMid = { x: 0, y: 0 },
    currentMid = { x: 0, y: 0 },
    stageOrigin = { left: 0, top: 0 },
    startScroll = { left: 0, top: 0 },
} = {}) {
    const safeStartDist = Math.max(12, Number(startDist) || 12);
    const ratio = (Number(currentDist) || safeStartDist) / safeStartDist;
    const baseZoom = clampHefterZoom(startZoom);
    const targetZoom = clampHefterZoom(baseZoom * ratio);
    const stageScale = Math.max(0.2, targetZoom / Math.max(0.1, baseZoom));

    // Anchor relative to the visible stage top-left at gesture start
    const anchorX = (Number(startMid.x) || 0) - (Number(stageOrigin.left) || 0);
    const anchorY = (Number(startMid.y) || 0) - (Number(stageOrigin.top) || 0);
    const panDx = (Number(currentMid.x) || 0) - (Number(startMid.x) || 0);
    const panDy = (Number(currentMid.y) || 0) - (Number(startMid.y) || 0);

    // Transform: translate3d(tx, ty, 0) scale(stageScale) with transform-origin: 0 0
    const translateX = panDx + anchorX * (1 - stageScale);
    const translateY = panDy + anchorY * (1 - stageScale);

    // Final scroll positions once CSS scale is committed into layout hefterZoom
    const nextScrollLeft = Math.max(0, Math.round((Number(startScroll.left) || 0) * stageScale - translateX));
    const nextScrollTop = Math.max(0, Math.round((Number(startScroll.top) || 0) * stageScale - translateY));

    return {
        targetZoom,
        stageScale: Math.round(stageScale * 10000) / 10000,
        translateX: Math.round(translateX * 10) / 10,
        translateY: Math.round(translateY * 10) / 10,
        nextScrollLeft,
        nextScrollTop,
    };
}

export function reconcilePinchScrollBounds({ nextScrollLeft = 0, nextScrollTop = 0, maxScrollLeft = Infinity, maxScrollTop = Infinity } = {}) {
    const clampedLeft = Math.max(0, Math.min(Math.max(0, Number(maxScrollLeft) || 0), Math.round(Number(nextScrollLeft) || 0)));
    const clampedTop = Math.max(0, Math.min(Math.max(0, Number(maxScrollTop) || 0), Math.round(Number(nextScrollTop) || 0)));
    return { scrollLeft: clampedLeft, scrollTop: clampedTop };
}

/**
 * Computes new scrollLeft/scrollTop when zooming smoothly toward a viewport point
 * (used for Ctrl/Cmd+Wheel, trackpad pinch, and double-tap zoom).
 */
export function computeCursorAnchoredZoomScroll({
    currentZoom = 1,
    targetZoom = 1,
    anchorX = 0, // cursor offset relative to scroll container left
    anchorY = 0, // cursor offset relative to scroll container top
    scrollLeft = 0,
    scrollTop = 0,
} = {}) {
    const z0 = clampHefterZoom(currentZoom);
    const z1 = clampHefterZoom(targetZoom);
    const scale = z1 / Math.max(0.1, z0);
    const ax = Number(anchorX) || 0;
    const ay = Number(anchorY) || 0;
    const sl = Number(scrollLeft) || 0;
    const st = Number(scrollTop) || 0;
    return {
        targetZoom: z1,
        scale: Math.round(scale * 10000) / 10000,
        nextScrollLeft: Math.max(0, Math.round((sl + ax) * scale - ax)),
        nextScrollTop: Math.max(0, Math.round((st + ay) * scale - ay)),
    };
}

/**
 * Multi-touch pointer arbiter preventing accidental ghost ink lines when 2+ fingers land.
 */
export function createMultiTouchCanvasArbiter({ touchInkDelayMs = 60, multiTapMaxMs = 275, multiTapMaxMovePx = 14 } = {}) {
    const activePointers = new Map();
    let mode = 'idle'; // 'idle' | 'pending-touch' | 'ink' | 'pinch' | 'multi-tap'
    let maxPointerCount = 0;
    let firstDownAt = 0;

    const getPointersArray = () => Array.from(activePointers.values());

    const pointerDown = ({ pointerId, pointerType = 'touch', clientX = 0, clientY = 0, now = Date.now() }) => {
        activePointers.set(pointerId, {
            pointerId,
            pointerType,
            startX: Number(clientX) || 0,
            startY: Number(clientY) || 0,
            clientX: Number(clientX) || 0,
            clientY: Number(clientY) || 0,
            downAt: now,
        });
        if (activePointers.size === 1) {
            maxPointerCount = 1;
            firstDownAt = now;
            if (pointerType === 'pen' || pointerType === 'mouse') {
                mode = 'ink';
                return { action: 'start-ink', pointerId, mode };
            }
            mode = 'pending-touch';
            return { action: 'hold-pending-touch', pointerId, delayMs: touchInkDelayMs, mode };
        }

        maxPointerCount = Math.max(maxPointerCount, activePointers.size);
        const wasInk = mode === 'ink';
        mode = activePointers.size >= 3 ? 'multi-tap' : 'pinch';
        return {
            action: 'switch-to-pinch',
            cancelInk: wasInk || mode !== 'ink',
            pointerCount: activePointers.size,
            pointers: getPointersArray(),
            mode,
        };
    };

    const promotePendingTouch = (pointerId, now = Date.now()) => {
        if (mode !== 'pending-touch' || activePointers.size !== 1 || !activePointers.has(pointerId)) {
            return { action: 'noop', mode };
        }
        const entry = activePointers.get(pointerId);
        if ((now - entry.downAt) < (touchInkDelayMs - 5)) {
            return { action: 'noop', mode };
        }
        mode = 'ink';
        return { action: 'commit-pending-ink', pointerId, entry, mode };
    };

    const pointerMove = ({ pointerId, clientX = 0, clientY = 0 }) => {
        const entry = activePointers.get(pointerId);
        if (!entry) return { action: 'noop', mode };
        entry.clientX = Number(clientX) || 0;
        entry.clientY = Number(clientY) || 0;
        if (mode === 'pinch' || activePointers.size >= 2) {
            return { action: 'pinch-move', pointers: getPointersArray(), mode };
        }
        if (mode === 'ink') {
            return { action: 'ink-move', pointerId, mode };
        }
        return { action: 'pending-move', pointerId, mode };
    };

    const pointerUp = ({ pointerId, now = Date.now() }) => {
        const removed = activePointers.get(pointerId);
        const remainingBeforeDelete = getPointersArray();
        let maxDisp = 0;
        for (const p of remainingBeforeDelete) {
            maxDisp = Math.max(maxDisp, Math.hypot(p.clientX - p.startX, p.clientY - p.startY));
        }
        activePointers.delete(pointerId);

        if (activePointers.size > 0) {
            return { action: 'pointer-partial-up', remainingCount: activePointers.size, mode };
        }

        const duration = now - firstDownAt;
        const endedCount = maxPointerCount;
        const prevMode = mode;
        mode = 'idle';
        maxPointerCount = 0;

        if (endedCount === 3 && duration <= multiTapMaxMs && maxDisp <= multiTapMaxMovePx) {
            return { action: 'three-finger-tap', gesture: 'redo', prevMode, removed };
        }
        if (endedCount === 2 && duration <= multiTapMaxMs && maxDisp <= multiTapMaxMovePx) {
            return { action: 'two-finger-tap', gesture: 'undo', prevMode, removed };
        }
        if (prevMode === 'pinch' || prevMode === 'multi-tap') {
            return { action: 'end-pinch', prevMode };
        }
        if (prevMode === 'pending-touch' && removed) {
            return { action: 'tap-or-short-stroke', pointerId, entry: removed, prevMode };
        }
        return { action: 'end-ink', pointerId, prevMode };
    };

    const reset = () => {
        activePointers.clear();
        mode = 'idle';
        maxPointerCount = 0;
        firstDownAt = 0;
    };

    return {
        pointerDown,
        promotePendingTouch,
        pointerMove,
        pointerUp,
        reset,
        getMode: () => mode,
        getActiveCount: () => activePointers.size,
    };
}

/**
 * Full-text search + library view filtering (Dokumente, Favoriten, Zuletzt, Papierkorb).
 */
export function searchAndFilterHefterNotebooks(notebooks = [], {
    libraryView = 'documents', // 'documents' | 'favorites' | 'recent' | 'trash'
    selectedSubjectId = '__all__',
    selectedFolderId = 'all',
    folders = [],
    typeFilter = 'all', // 'all' | 'note' | 'scan' | 'pdf' | 'bookmarked'
    bookmarkOnly = false,
    query = '',
    sortBy = 'recent', // 'recent' | 'title' | 'created'
    getSubjectName = () => '',
    getFolderName = () => '',
    getTaskLabel = () => '',
} = {}) {
    const q = String(query || '').trim().toLowerCase();
    const view = ['documents', 'favorites', 'recent', 'trash'].includes(libraryView) ? libraryView : 'documents';
    const tf = typeFilter || 'all';
    const list = Array.isArray(notebooks) ? notebooks : [];
    const allowedFolders = (selectedFolderId !== 'all' && Array.isArray(folders) && folders.length > 0)
        ? getDescendantFolderIds(folders, selectedFolderId)
        : (selectedFolderId !== 'all' ? new Set([selectedFolderId]) : null);

    const matches = [];
    for (const n of list) {
        if (!n || n.deleted) continue;
        const isTrashed = Boolean(n.trashed);
        if (view === 'trash') {
            if (!isTrashed) continue;
        } else {
            if (isTrashed) continue;
        }

        if (view === 'documents') {
            if (selectedSubjectId !== '__all__' && n.subjectId !== selectedSubjectId) continue;
            if (allowedFolders && !allowedFolders.has(n.folderId)) continue;
        }

        const pages = Array.isArray(n.pages) ? n.pages : [];
        const hasBookmarks = pages.some((p) => Boolean(p?.bookmarked));
        const isFav = Boolean(n.favorite) || hasBookmarks;

        if (view === 'favorites' && !isFav) continue;
        if (bookmarkOnly && !hasBookmarks) continue;
        if (tf === 'bookmarked' && !hasBookmarks) continue;
        if (tf === 'pdf' && !pages.some((p) => p?.backgroundType === 'pdf')) continue;
        if (tf === 'scan' && !pages.some((p) => p?.backgroundType === 'scan')) continue;
        if (tf === 'note' && !pages.every((p) => p?.backgroundType !== 'pdf' && p?.backgroundType !== 'scan')) continue;

        const matchedPages = [];
        if (q) {
            const docHay = [
                n.title,
                getSubjectName(n.subjectId),
                getFolderName(n.folderId),
                getTaskLabel(n.taskId),
            ].filter(Boolean).join(' ').toLowerCase();

            pages.forEach((p, pageIndex) => {
                if (!p) return;
                const pageParts = [
                    p.outlineTitle || '',
                    p.pdfSourceName || '',
                    ...(p.textBoxes || []).flatMap((tb) => [tb?.text || '', ...(tb?.items || []).map((i) => i?.text || '')]),
                    ...(p.stickers || []).map((stk) => stk?.text || ''),
                ].filter(Boolean);
                const pageHay = pageParts.join(' · ');
                const idx = pageHay.toLowerCase().indexOf(q);
                if (idx >= 0) {
                    const start = Math.max(0, idx - 14);
                    const rawSnippet = pageHay.slice(start, idx + q.length + 22).trim();
                    matchedPages.push({
                        pageId: p.id,
                        pageIndex,
                        snippet: (start > 0 ? '…' : '') + rawSnippet + (idx + q.length + 22 < pageHay.length ? '…' : ''),
                    });
                }
            });

            if (!docHay.includes(q) && matchedPages.length === 0) {
                continue;
            }
        }

        matches.push({ notebook: n, matchedPages });
    }

    const effectiveSort = view === 'recent' ? 'recent' : sortBy;
    matches.sort((aWrap, bWrap) => {
        const a = aWrap.notebook;
        const b = bWrap.notebook;
        if (view === 'trash') {
            return (Number(b.trashedAt) || 0) - (Number(a.trashedAt) || 0);
        }
        if (effectiveSort === 'title') {
            return String(a.title || '').localeCompare(String(b.title || ''), 'de', { sensitivity: 'base' });
        }
        if (effectiveSort === 'created') {
            return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
        }
        return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
    });

    return matches;
}

/**
 * Evaluates live swipe physics for tab pagers (Main Tabs, Planner Subtabs, Horizontal Page Pager).
 */
export function evaluateSwipeSnap({ dx = 0, vx = 0, containerWidth = 390, ratioThreshold = 0.35, velocityThreshold = 0.45 } = {}) {
    const w = Math.max(120, Number(containerWidth) || 390);
    const absDx = Math.abs(Number(dx) || 0);
    const absVx = Math.abs(Number(vx) || 0);
    const triggeredByDist = absDx >= w * ratioThreshold;
    const triggeredByVel = absVx >= velocityThreshold && absDx >= 24;
    if (!triggeredByDist && !triggeredByVel) {
        return { shouldCommit: false, direction: 0 };
    }
    return {
        shouldCommit: true,
        direction: (Number(dx) || 0) < 0 ? 1 : -1, // dx < 0 (swipe left) -> next tab (+1)
    };
}

export function isLeftEdgeSwipeZone(clientX, maxZonePx = SCHOOLY_EDGE_SWIPE_ZONE_PX) {
    const x = Number(clientX);
    return Number.isFinite(x) && x >= 0 && x <= maxZonePx;
}

export function evaluateHorizontalActionSwipe({ dx = 0, dy = 0, threshold = 64 } = {}) {
    const adx = Math.abs(Number(dx) || 0);
    const ady = Math.abs(Number(dy) || 0);
    if (adx < 12 || adx <= ady * 1.35) {
        return { locked: ady > 12 ? 'vertical' : null, action: null };
    }
    if (adx < threshold) {
        return { locked: 'horizontal', action: null };
    }
    return {
        locked: 'horizontal',
        action: dx > 0 ? 'right' : 'left',
    };
}

/**
 * Extracts selected strokes/shapes/textBoxes into a normalized reusable element stamp.
 */
export function extractCustomElementFromLasso(page, sel, { name = 'Mein Element' } = {}) {
    if (!page || !sel || !sel.bounds) return null;
    const ox = Number(sel.bounds.x) || 0;
    const oy = Number(sel.bounds.y) || 0;
    const w = Math.max(40, Math.round(Number(sel.bounds.w) || 120));
    const h = Math.max(40, Math.round(Number(sel.bounds.h) || 120));
    const strokeSet = new Set(sel.strokeIds || []);
    const shapeSet = new Set(sel.shapeIds || []);
    const tbSet = new Set(sel.textBoxIds || []);

    const strokes = (page.strokes || [])
        .filter((s) => strokeSet.has(s.id))
        .map((s) => ({
            tool: s.tool || 'pen',
            penStyle: s.penStyle || 'fountain',
            strokePattern: s.strokePattern || 'solid',
            width: Number(s.width) || 4.4,
            colorId: s.colorId || 'ink',
            color: s.color || '',
            simulatePressure: Boolean(s.simulatePressure),
            points: (s.points || []).map((pt) => [
                Math.round(((Number(pt[0]) || 0) - ox) * 10) / 10,
                Math.round(((Number(pt[1]) || 0) - oy) * 10) / 10,
                Math.round((Number(pt[2]) || 0.5) * 100) / 100,
            ]),
        }));

    const shapes = (page.shapes || [])
        .filter((sh) => shapeSet.has(sh.id))
        .map((sh) => ({
            kind: sh.kind || 'rect',
            x1: Math.round((Number(sh.x1) || 0) - ox),
            y1: Math.round((Number(sh.y1) || 0) - oy),
            x2: Math.round((Number(sh.x2) || 0) - ox),
            y2: Math.round((Number(sh.y2) || 0) - oy),
            width: Number(sh.width) || 3.5,
            colorId: sh.colorId || 'ink',
            color: sh.color || '',
            fillEnabled: Boolean(sh.fillEnabled),
        }));

    const textBoxes = (page.textBoxes || [])
        .filter((tb) => tbSet.has(tb.id))
        .map((tb) => ({
            x: Math.round((Number(tb.x) || 0) - ox),
            y: Math.round((Number(tb.y) || 0) - oy),
            w: Number(tb.w) || 260,
            h: Number(tb.h) || 54,
            fontSize: Number(tb.fontSize) || 22,
            fontFamily: tb.fontFamily || 'sans',
            bold: Boolean(tb.bold),
            italic: Boolean(tb.italic),
            colorId: tb.colorId || 'ink',
            color: tb.color || '',
            text: String(tb.text || ''),
        }));

    if (strokes.length === 0 && shapes.length === 0 && textBoxes.length === 0) {
        return null;
    }

    return {
        id: 'el_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        name: String(name || 'Mein Element').trim().slice(0, 40) || 'Mein Element',
        width: w,
        height: h,
        strokes,
        shapes,
        textBoxes,
        createdAt: Date.now(),
    };
}
