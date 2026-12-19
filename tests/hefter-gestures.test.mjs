import test from 'node:test';
import assert from 'node:assert/strict';
import {
    clampHefterZoom,
    computePinchStageState,
    createMultiTouchCanvasArbiter,
    searchAndFilterHefterNotebooks,
    evaluateSwipeSnap,
    isLeftEdgeSwipeZone,
    evaluateHorizontalActionSwipe,
    extractCustomElementFromLasso,
    reconcilePinchScrollBounds,
    computeCursorAnchoredZoomScroll,
} from '../src/hefter-gestures.js';

test('Multi-Touch Arbiter startet Stift/Maus sofort, verzögert Touch 60ms und bricht bei 2. Finger ab', () => {
    const arbiter = createMultiTouchCanvasArbiter({ touchInkDelayMs: 60 });

    // Pen commits immediately
    const penDown = arbiter.pointerDown({ pointerId: 1, pointerType: 'pen', clientX: 100, clientY: 100, now: 1000 });
    assert.equal(penDown.action, 'start-ink');
    arbiter.pointerUp({ pointerId: 1, now: 1200 });

    // Single touch stays pending until 60ms elapse or 2nd finger lands
    const t1 = arbiter.pointerDown({ pointerId: 10, pointerType: 'touch', clientX: 200, clientY: 200, now: 2000 });
    assert.equal(t1.action, 'hold-pending-touch');
    assert.equal(arbiter.promotePendingTouch(10, 2020).action, 'noop');

    // Second finger lands at 2030ms -> cancels ink cleanly and switches to pinch
    const t2 = arbiter.pointerDown({ pointerId: 11, pointerType: 'touch', clientX: 300, clientY: 220, now: 2030 });
    assert.equal(t2.action, 'switch-to-pinch');
    assert.equal(t2.cancelInk, true);
    assert.equal(arbiter.getMode(), 'pinch');

    // 2-finger tap under 275ms & <14px triggers Undo
    arbiter.pointerUp({ pointerId: 11, now: 2140 });
    const end2 = arbiter.pointerUp({ pointerId: 10, now: 2150 });
    assert.equal(end2.action, 'two-finger-tap');
    assert.equal(end2.gesture, 'undo');
});

test('Multi-Touch Arbiter erkennt 3-Finger-Tap als Redo', () => {
    const arbiter = createMultiTouchCanvasArbiter();
    arbiter.pointerDown({ pointerId: 1, pointerType: 'touch', clientX: 100, clientY: 100, now: 1000 });
    arbiter.pointerDown({ pointerId: 2, pointerType: 'touch', clientX: 140, clientY: 100, now: 1020 });
    arbiter.pointerDown({ pointerId: 3, pointerType: 'touch', clientX: 180, clientY: 100, now: 1030 });
    arbiter.pointerUp({ pointerId: 1, now: 1150 });
    arbiter.pointerUp({ pointerId: 2, now: 1160 });
    const res = arbiter.pointerUp({ pointerId: 3, now: 1170 });
    assert.equal(res.action, 'three-finger-tap');
    assert.equal(res.gesture, 'redo');
});

test('computePinchStageState verankert Zoom am Mittelpunkt und begrenzt Min/Max', () => {
    const out = computePinchStageState({
        startZoom: 1.0,
        startDist: 100,
        currentDist: 200,
        startMid: { x: 400, y: 300 },
        currentMid: { x: 420, y: 310 },
        stageOrigin: { left: 100, top: 100 },
        startScroll: { left: 50, top: 80 },
    });
    assert.equal(out.targetZoom, 2.0);
    assert.equal(out.stageScale, 2);
    // anchorX = 300, panDx = 20 -> 20 + 300*(1 - 2) = -280
    assert.equal(out.translateX, -280);
    assert.equal(clampHefterZoom(9), 3.0);
    assert.equal(clampHefterZoom(0.1), 0.4);
});

test('searchAndFilterHefterNotebooks trennt Dokumente, Favoriten, Papierkorb und liefert Seiten-Treffer', () => {
    const docs = [
        {
            id: 'd1',
            title: 'Analysis',
            subjectId: 'math',
            folderId: '',
            favorite: true,
            trashed: false,
            updatedAt: 500,
            pages: [
                { id: 'p1', outlineTitle: 'Grenzwerte', textBoxes: [{ text: 'Limes Formel' }] },
                { id: 'p2', outlineTitle: 'Ableitung', textBoxes: [{ text: 'Kettenregel Beispiel' }] },
            ],
        },
        {
            id: 'd2',
            title: 'Gelöschtes Blatt',
            subjectId: 'math',
            folderId: '',
            trashed: true,
            trashedAt: 900,
            updatedAt: 900,
            pages: [{ id: 'p3', textBoxes: [] }],
        },
    ];

    assert.deepEqual(searchAndFilterHefterNotebooks(docs, { libraryView: 'documents' }).map((r) => r.notebook.id), ['d1']);
    assert.deepEqual(searchAndFilterHefterNotebooks(docs, { libraryView: 'trash' }).map((r) => r.notebook.id), ['d2']);
    assert.deepEqual(searchAndFilterHefterNotebooks(docs, { libraryView: 'favorites' }).map((r) => r.notebook.id), ['d1']);

    const searchHits = searchAndFilterHefterNotebooks(docs, { libraryView: 'documents', query: 'Kettenregel' });
    assert.equal(searchHits.length, 1);
    assert.equal(searchHits[0].matchedPages[0].pageId, 'p2');
    assert.equal(searchHits[0].matchedPages[0].pageIndex, 1);
});

test('App-weite Swipe-Physik und Edge-Back-Zonen arbeiten exakt', () => {
    assert.equal(evaluateSwipeSnap({ dx: -150, vx: -0.1, containerWidth: 390 }).shouldCommit, true);
    assert.equal(evaluateSwipeSnap({ dx: -150, vx: -0.1, containerWidth: 390 }).direction, 1);
    assert.equal(evaluateSwipeSnap({ dx: 45, vx: 0.7, containerWidth: 390 }).shouldCommit, true);
    assert.equal(evaluateSwipeSnap({ dx: 45, vx: 0.7, containerWidth: 390 }).direction, -1);
    assert.equal(evaluateSwipeSnap({ dx: 40, vx: 0.1, containerWidth: 390 }).shouldCommit, false);

    assert.equal(isLeftEdgeSwipeZone(18), true);
    assert.equal(isLeftEdgeSwipeZone(44), false);

    assert.equal(evaluateHorizontalActionSwipe({ dx: -80, dy: 10 }).action, 'left');
    assert.equal(evaluateHorizontalActionSwipe({ dx: 20, dy: 50 }).locked, 'vertical');
});

test('extractCustomElementFromLasso normalisiert Koordinaten relativ zum Auswahl-Rahmen', () => {
    const page = {
        strokes: [{ id: 's1', points: [[110, 220, 0.5], [150, 240, 0.6]] }],
        shapes: [{ id: 'sh1', kind: 'rect', x1: 100, y1: 200, x2: 180, y2: 260 }],
        textBoxes: [{ id: 't1', x: 105, y: 205, w: 120, h: 40, text: 'Satz' }],
    };
    const el = extractCustomElementFromLasso(page, {
        strokeIds: ['s1'],
        shapeIds: ['sh1'],
        textBoxIds: ['t1'],
        bounds: { x: 100, y: 200, w: 130, h: 70 },
    }, { name: 'Merksatz Box' });
    assert.equal(el.name, 'Merksatz Box');
    assert.equal(el.strokes[0].points[0][0], 10);
    assert.equal(el.strokes[0].points[0][1], 20);
    assert.equal(el.shapes[0].x1, 0);
    assert.equal(el.textBoxes[0].x, 5);
    assert.equal(el.textBoxes[0].italic, false);
});

test('searchAndFilterHefterNotebooks inkludiert Unterordner bei Ordnerauswahl und extractCustomElementFromLasso behält kursiv', () => {
    const folders = [
        { id: 'fld_parent', subjectId: 'math', parentFolderId: '', name: 'Klasse 11' },
        { id: 'fld_child', subjectId: 'math', parentFolderId: 'fld_parent', name: 'Halbjahr 2' },
    ];
    const docs = [
        { id: 'd_root', title: 'Stoff', subjectId: 'math', folderId: 'fld_parent', updatedAt: 100, pages: [{ id: 'p1', textBoxes: [] }] },
        { id: 'd_child', title: 'Integrale', subjectId: 'math', folderId: 'fld_child', updatedAt: 200, pages: [{ id: 'p2', textBoxes: [] }] },
    ];
    const res = searchAndFilterHefterNotebooks(docs, {
        libraryView: 'documents',
        selectedSubjectId: 'math',
        selectedFolderId: 'fld_parent',
        folders,
    });
    assert.deepEqual(res.map((r) => r.notebook.id), ['d_child', 'd_root']);

    const elItalic = extractCustomElementFromLasso({
        strokes: [],
        shapes: [],
        textBoxes: [{ id: 't2', x: 110, y: 210, italic: true, text: 'Kursiv' }],
    }, {
        textBoxIds: ['t2'],
        bounds: { x: 100, y: 200, w: 100, h: 40 },
    });
    assert.equal(elItalic.textBoxes[0].italic, true);
});

test('reconcilePinchScrollBounds klemmt Scroll-Positionen sauber auf 0..maxScroll', () => {
    assert.deepEqual(
        reconcilePinchScrollBounds({
            nextScrollLeft: -45.2,
            nextScrollTop: 1230.6,
            maxScrollLeft: 400,
            maxScrollTop: 900,
        }),
        { scrollLeft: 0, scrollTop: 900 }
    );
    assert.deepEqual(
        reconcilePinchScrollBounds({
            nextScrollLeft: 149.6,
            nextScrollTop: 312.4,
            maxScrollLeft: 500,
            maxScrollTop: 800,
        }),
        { scrollLeft: 150, scrollTop: 312 }
    );
});

test('computeCursorAnchoredZoomScroll hält den Punkt unter dem Cursor beim Zoomen exakt fixiert', () => {
    const zoomedIn = computeCursorAnchoredZoomScroll({
        currentZoom: 1.0,
        targetZoom: 2.0,
        anchorX: 300,
        anchorY: 200,
        scrollLeft: 50,
        scrollTop: 100,
    });
    assert.equal(zoomedIn.targetZoom, 2.0);
    assert.equal(zoomedIn.scale, 2);
    // (50+300)*2 - 300 = 400; (100+200)*2 - 200 = 400
    assert.equal(zoomedIn.nextScrollLeft, 400);
    assert.equal(zoomedIn.nextScrollTop, 400);

    const clampedOut = computeCursorAnchoredZoomScroll({
        currentZoom: 1.0,
        targetZoom: 0.1,
        anchorX: 100,
        anchorY: 100,
        scrollLeft: 0,
        scrollTop: 0,
    });
    assert.equal(clampedOut.targetZoom, 0.4);
    assert.equal(clampedOut.nextScrollLeft, 0);
    assert.equal(clampedOut.nextScrollTop, 0);
});
