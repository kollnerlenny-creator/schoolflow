import test from 'node:test';
import assert from 'node:assert/strict';
import {
    A4_PAGE_WIDTH,
    A4_PAGE_HEIGHT,
    createHefterFolder,
    buildDefaultSectionsForSubject,
    applyScanFilterToImageData,
    createNotebookDoc,
    createNotePage,
    getPerfectInkPath,
    hitTestStroke,
    mergeNotebookDocs,
    normalizeHefterAccessConfig,
    resolveHefterAccess,
    createHefterLocalStore,
    insertNotePageAfter,
    moveNotebookPage,
    parsePdfPageRange,
    computePdfPageMmSize,
    HEFTER_COVER_STYLES,
    getPaperLineMetrics,
    snapCoordinatesToPaperLines,
    getShapeSvgPath,
    detectSimpleGeometricShape,
    hitTestShape,
    pointInPolygon,
    selectPageItemsInLasso,
    computeSelectionBounds,
    translateLassoSelectionOnPage,
    normalizeImageCropFractions,
    HEFTER_TEXT_FONTS,
    HEFTER_PEN_COLORS,
    HEFTER_PAPER_TEMPLATES,
    HEFTER_PEN_STYLES,
    normalizeTextBoxFontFamily,
    resolveTextBoxFontMeta,
    resolvePageDimensions,
    splitStrokeAtPoint,
    detectScribbleEraseGesture,
    findStrokesHitByPolyline,
    snapRulerAngle,
    projectPointOntoRulerEdge,
    snapShapeEndpointsToPage,
    isTrashExpired,
    getTrashDaysRemaining,
    HEFTER_COLOR_PALETTES,
    HEFTER_COVER_EMOJIS,
    getDescendantFolderIds,
    getOrderedHefterFolders,
    captureLassoSelectionSnapshot,
    transformLassoSelectionOnPage,
    reorderEntityInPageList,
    snapshotPageState,
    hydratePageInkPaths,
    createPageDeltaCommand,
    createStructureDeltaCommand,
    applyDeltaCommand,
    getDefaultScanCorners,
    clampScanCorners,
    computeHomographyMatrix,
    applyHomography,
    warpImageDataPerspective,
    normalizeScanIllumination,
    stripPageTransientInkPaths,
    splitNotebookForCloud,
    assembleNotebookFromCloud,
    dataUrlToBlobAsync,
    blobToDataUrlAsync,
} from '../src/hefter-engine.js';
import {
    uploadScanToDriveAppData,
    downloadScanFromDriveAppData,
    deleteScanFromDriveAppData,
    isTransientDriveError,
    withDriveRetry,
    processDriveSyncQueue,
} from '../src/hefter-drive-sync.js';

test('createNotebookDoc erzeugt sauberes A4-Blatt mit Standard-Vorlage', () => {
    const doc = createNotebookDoc({
        subjectId: 'sub_math',
        folderId: 'fld_1',
        title: 'Analysis Kurvendiskussion',
        paperTemplate: 'grid',
    });
    assert.equal(doc.subjectId, 'sub_math');
    assert.equal(doc.folderId, 'fld_1');
    assert.equal(doc.paperTemplate, 'grid');
    assert.equal(doc.pages.length, 1);
    assert.equal(doc.pages[0].width, A4_PAGE_WIDTH);
    assert.equal(doc.pages[0].height, A4_PAGE_HEIGHT);
});

test('createHefterFolder legt Register pro Fach mit Sortierung an', () => {
    const folder = createHefterFolder({ subjectId: 'sub_bio', name: 'Genetik', sortOrder: 2 });
    assert.equal(folder.subjectId, 'sub_bio');
    assert.equal(folder.name, 'Genetik');
    assert.equal(folder.sortOrder, 2);
    assert.equal(folder.deleted, false);
});

test('buildDefaultSectionsForSubject erstellt Standard-Hefter-Bereiche ohne Duplikate', () => {
    const first = buildDefaultSectionsForSubject({ subjectId: 'sub_math', existingFolders: [] });
    assert.deepEqual(first.map((f) => f.name), ['Mitschriften', 'Übungsteil', 'Arbeitsblätter', 'Klausuren']);
    const second = buildDefaultSectionsForSubject({ subjectId: 'sub_math', existingFolders: first.slice(0, 2) });
    assert.deepEqual(second.map((f) => f.name), ['Arbeitsblätter', 'Klausuren']);
});

test('applyScanFilterToImageData hellt hellen Papierhintergrund auf und schärft Schrift im S/W Scan', () => {
    const pixels = new Uint8ClampedArray([
        210, 210, 200, 255, // helles Papier -> weiß
        40, 40, 45, 255,    // dunkle Schrift -> dunkel
    ]);
    applyScanFilterToImageData(pixels, 'bw');
    assert.equal(pixels[0], 255);
    assert.ok(pixels[4] < 35);
});

test('getPerfectInkPath generiert flüssigen SVG-Pfad für Stift und Textmarker', () => {
    const pts = [
        [100, 120, 0.4],
        [112, 125, 0.5],
        [135, 140, 0.6],
        [160, 152, 0.45],
    ];
    const penPath = getPerfectInkPath(pts, { tool: 'pen', size: 4 });
    const markerPath = getPerfectInkPath(pts, { tool: 'highlighter', size: 22 });
    assert.ok(penPath.startsWith('M '));
    assert.ok(penPath.includes('Q '));
    assert.ok(markerPath.startsWith('M '));
});

test('hitTestStroke trifft gezeichnete Linien exakt und ignoriert entfernte Klicks', () => {
    const stroke = {
        id: 'st_1',
        width: 4,
        points: [[100, 100, 0.5], [200, 100, 0.5]],
    };
    assert.equal(hitTestStroke(stroke, 150, 106, 12), true);
    assert.equal(hitTestStroke(stroke, 150, 140, 12), false);
});

test('mergeNotebookDocs führt parallele Offline-Notizen von Laptop und Handy verlustfrei zusammen', () => {
    const basePage = createNotePage({ id: 'pg_1', pageIndex: 0 });
    const laptopDoc = {
        id: 'doc_1',
        subjectId: 'sub_eth',
        title: 'Ethik Mitschrift',
        updatedAt: 2000,
        pages: [{
            ...basePage,
            updatedAt: 2000,
            strokes: [
                { id: 'st_shared', points: [[10, 10, 0.5]], updatedAt: 1000 },
                { id: 'st_laptop', points: [[30, 30, 0.5]], updatedAt: 2000 },
            ],
            textBoxes: [
                { id: 'tb_laptop', x: 50, y: 80, text: 'Definition am Laptop', updatedAt: 2000 },
            ],
            deletedStrokeIds: ['st_erased'],
            deletedTextBoxIds: [],
        }],
    };
    const handyDoc = {
        id: 'doc_1',
        subjectId: 'sub_eth',
        title: 'Ethik Mitschrift',
        updatedAt: 1900,
        pages: [{
            ...basePage,
            updatedAt: 1900,
            strokes: [
                { id: 'st_shared', points: [[10, 10, 0.5]], updatedAt: 1000 },
                { id: 'st_erased', points: [[20, 20, 0.5]], updatedAt: 1100 },
                { id: 'st_handy', points: [[90, 90, 0.6]], updatedAt: 1900 },
            ],
            textBoxes: [
                { id: 'tb_handy', x: 100, y: 200, text: 'Notiz vom Handy', updatedAt: 1900 },
            ],
            deletedStrokeIds: [],
            deletedTextBoxIds: [],
        }],
    };

    const merged = mergeNotebookDocs(laptopDoc, handyDoc);
    const strokeIds = merged.pages[0].strokes.map((s) => s.id).sort();
    const boxIds = merged.pages[0].textBoxes.map((t) => t.id).sort();
    assert.deepEqual(strokeIds, ['st_handy', 'st_laptop', 'st_shared']);
    assert.deepEqual(boxIds, ['tb_handy', 'tb_laptop']);
});

test('resolveHefterAccess steuert Admin-Freischaltung exakt nach Modus und UIDs', () => {
    assert.equal(resolveHefterAccess({ mode: 'none', enabledUids: ['u1'] }, { uid: 'u1' }), false);
    assert.equal(resolveHefterAccess({ mode: 'selected', enabledUids: ['u1'] }, { uid: 'u1' }), true);
    assert.equal(resolveHefterAccess({ mode: 'selected', enabledUids: ['u1'] }, { uid: 'u2' }), false);
    assert.equal(resolveHefterAccess({ mode: 'all', enabledUids: [] }, { uid: 'u99' }), true);
    assert.deepEqual(normalizeHefterAccessConfig({ mode: 'invalid', enabledUids: [' u1 ', 'u1', ''] }), {
        mode: 'none',
        enabledUids: ['u1'],
        updatedAt: null,
    });
});

test('createHefterLocalStore speichert und liest Offline-Dokumente deterministisch', async () => {
    const store = createHefterLocalStore('test_db');
    await store.setJson('folders_u1', [{ id: 'f1', name: 'Physik' }]);
    const loaded = await store.getJson('folders_u1', []);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].name, 'Physik');
});

test('Google Drive appDataFolder Upload, Download und Löschen arbeiten sauber', async () => {
    const sampleDataUrl = 'data:image/jpeg;base64,' + Buffer.from('hello-scan').toString('base64');
    const calls = [];
    const mockFetch = async (url, opts = {}) => {
        calls.push({ url, method: opts.method || 'GET' });
        if (url.includes('spaces=appDataFolder')) {
            return { ok: true, json: async () => ({ files: [] }) };
        }
        if (url.includes('uploadType=multipart')) {
            return { ok: true, json: async () => ({ id: 'drv_123', name: 'scan.jpg' }) };
        }
        if (url.includes('alt=media')) {
            return {
                ok: true,
                headers: { get: () => 'image/jpeg' },
                arrayBuffer: async () => {
                    const b = Buffer.from('hello-scan');
                    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
                },
            };
        }
        if (opts.method === 'DELETE') {
            return { ok: true, status: 204 };
        }
        return { ok: false, status: 404, text: async () => '' };
    };

    const up = await uploadScanToDriveAppData('tok_abc', { assetId: 'ast_1', dataUrl: sampleDataUrl }, mockFetch);
    assert.equal(up.driveFileId, 'drv_123');
    const dl = await downloadScanFromDriveAppData('tok_abc', { driveFileId: 'drv_123' }, mockFetch);
    assert.equal(dl.dataUrl, sampleDataUrl);
    const del = await deleteScanFromDriveAppData('tok_abc', { driveFileId: 'drv_123' }, mockFetch);
    assert.equal(del, true);
    assert.equal(calls.some((c) => c.method === 'DELETE'), true);
});

test('parsePdfPageRange löst Bereiche, Einzelseiten und ungültige Grenzen sauber auf', () => {
    assert.deepEqual(parsePdfPageRange('', 4), [1, 2, 3, 4]);
    assert.deepEqual(parsePdfPageRange('3-1, 5, 2, 99', 6), [1, 2, 3, 5]);
    assert.deepEqual(parsePdfPageRange('ungueltig', 3), [1, 2, 3]);
});

test('insertNotePageAfter und moveNotebookPage sortieren Seiten lückenlos um', () => {
    const p1 = createNotePage({ id: 'pg_1', pageIndex: 0, backgroundType: 'pdf', pdfSourceName: 'Mathe.pdf', pdfPageNumber: 1 });
    const p2 = createNotePage({ id: 'pg_2', pageIndex: 1, backgroundType: 'pdf', pdfSourceName: 'Mathe.pdf', pdfPageNumber: 2 });

    const { pages: withNote, insertedPage, insertedIndex } = insertNotePageAfter([p1, p2], 'pg_1', { template: 'grid' });
    assert.equal(insertedIndex, 1);
    assert.equal(withNote.length, 3);
    assert.equal(withNote[1].id, insertedPage.id);
    assert.equal(withNote[1].template, 'grid');
    assert.deepEqual(withNote.map((p) => p.pageIndex), [0, 1, 2]);

    const moved = moveNotebookPage(withNote, 'pg_2', -1);
    assert.deepEqual(moved.map((p) => p.id), ['pg_1', 'pg_2', insertedPage.id]);
    assert.deepEqual(moved.map((p) => p.pageIndex), [0, 1, 2]);
});

test('computePdfPageMmSize wählt Hoch- und Querformat proportional zur Logikgröße', () => {
    const portrait = computePdfPageMmSize(1000, 1414);
    assert.equal(portrait.orientation, 'p');
    assert.equal(portrait.widthMm, 210);
    assert.ok(portrait.heightMm > 296 && portrait.heightMm < 298);

    const landscape = computePdfPageMmSize(1000, 563);
    assert.equal(landscape.orientation, 'l');
    assert.equal(landscape.widthMm, 297);
    assert.ok(landscape.heightMm > 166 && landscape.heightMm < 168);
});

test('mergeNotebookDocs bewahrt PDF-Seitenmetadaten beim Geräte-Merge', () => {
    const pdfPage = createNotePage({
        id: 'pg_pdf_1',
        pageIndex: 0,
        template: 'blank',
        backgroundType: 'pdf',
        backgroundAssetId: 'pdfp_abc',
        pdfSourceName: 'Skript.pdf',
        pdfPageNumber: 4,
    });
    const docA = {
        id: 'doc_pdf',
        subjectId: 'sub_phy',
        title: 'Skript Quanten',
        updatedAt: 3000,
        pages: [{ ...pdfPage, strokes: [{ id: 'st_1', points: [[10, 10, 0.5]], updatedAt: 3000 }], updatedAt: 3000 }],
    };
    const docB = {
        id: 'doc_pdf',
        subjectId: 'sub_phy',
        title: 'Skript Quanten',
        updatedAt: 2500,
        pages: [{ ...pdfPage, textBoxes: [{ id: 'tb_1', x: 50, y: 50, text: 'Wichtig', updatedAt: 2500 }], updatedAt: 2500 }],
    };

    const merged = mergeNotebookDocs(docA, docB);
    assert.equal(merged.pages[0].backgroundType, 'pdf');
    assert.equal(merged.pages[0].backgroundAssetId, 'pdfp_abc');
    assert.equal(merged.pages[0].pdfSourceName, 'Skript.pdf');
    assert.equal(merged.pages[0].pdfPageNumber, 4);
    assert.equal(merged.pages[0].strokes.length, 1);
    assert.equal(merged.pages[0].textBoxes.length, 1);
});

test('withDriveRetry wiederholt transiente 503/429 Fehler und bricht bei 401 sofort ab', async () => {
    let attempts = 0;
    const res = await withDriveRetry(async () => {
        attempts++;
        if (attempts < 3) {
            const err = new Error('Transient');
            err.status = attempts === 1 ? 503 : 429;
            throw err;
        }
        return 'ok';
    }, { maxAttempts: 3, baseDelayMs: 1, sleepFn: async () => {} });
    assert.equal(res, 'ok');
    assert.equal(attempts, 3);

    let authAttempts = 0;
    await assert.rejects(
        () => withDriveRetry(async () => {
            authAttempts++;
            const err = new Error('Unauthorized');
            err.status = 401;
            throw err;
        }, { maxAttempts: 3, baseDelayMs: 1, sleepFn: async () => {} }),
        (err) => err?.status === 401
    );
    assert.equal(authAttempts, 1);
    assert.equal(isTransientDriveError({ status: 503 }), true);
    assert.equal(isTransientDriveError({ status: 401 }), false);
});

test('processDriveSyncQueue lädt PDF/Scans getaggt hoch und stoppt sauber bei 401', async () => {
    const sampleDataUrl = 'data:image/jpeg;base64,' + Buffer.from('pdf-page-data').toString('base64');
    const uploadedMeta = [];
    const completed = [];
    let authExpiredCalled = false;

    const mockFetch = async (url, opts = {}) => {
        if (url.includes('spaces=appDataFolder')) {
            return { ok: true, json: async () => ({ files: [] }) };
        }
        if (url.includes('uploadType=multipart')) {
            const bodyText = Buffer.from(opts.body).toString('utf8');
            uploadedMeta.push(bodyText);
            return { ok: true, json: async () => ({ id: 'drv_pdf_1', name: 'schooly_pdf_pdfp_1.jpg' }) };
        }
        if (opts.method === 'DELETE') {
            return { ok: false, status: 401, text: async () => 'Expired' };
        }
        return { ok: false, status: 404, text: async () => '' };
    };

    const ops = [
        { op: 'upload', assetId: 'pdfp_1', kind: 'pdf' },
        { op: 'delete', assetId: 'ast_old', driveFileId: 'drv_old' },
        { op: 'upload', assetId: 'ast_next', kind: 'scan' },
    ];

    const summary = await processDriveSyncQueue(ops, {
        accessToken: 'tok_test',
        getLocalAsset: async (assetId) => ({ assetId, dataUrl: sampleDataUrl }),
        onUploaded: async (op, driveFileId) => {
            completed.push({ assetId: op.assetId, driveFileId });
        },
        onCompleted: (op) => {
            completed.push({ done: op.assetId });
        },
        onAuthExpired: () => {
            authExpiredCalled = true;
        },
        fetchImpl: mockFetch,
        retryOptions: { maxAttempts: 2, baseDelayMs: 1, sleepFn: async () => {} },
    });

    assert.equal(summary.succeeded, 1);
    assert.equal(summary.authExpired, true);
    assert.equal(authExpiredCalled, true);
    assert.equal(completed.some((c) => c.driveFileId === 'drv_pdf_1'), true);
    assert.equal(completed.some((c) => c.done === 'pdfp_1'), true);
    assert.ok(uploadedMeta[0].includes('"kind":"hefter-pdf-page"'));
    assert.ok(uploadedMeta[0].includes('schooly_pdf_pdfp_1.jpg'));
});

test('getPaperLineMetrics & snapCoordinatesToPaperLines richten Textboxen exakt an Liniert/Kariert/Cornell aus', () => {
    const linedMetrics = getPaperLineMetrics('lined', 'paper');
    assert.equal(linedMetrics.supportsSnap, true);
    assert.equal(linedMetrics.stepY, 36);
    assert.equal(getPaperLineMetrics('blank', 'paper').supportsSnap, false);
    assert.equal(getPaperLineMetrics('lined', 'pdf').supportsSnap, false);

    const snappedLined = snapCoordinatesToPaperLines({ template: 'lined', backgroundType: 'paper', x: 125, y: 112 });
    assert.equal(snappedLined.snapped, true);
    assert.equal(snappedLined.x, linedMetrics.marginX);
    assert.equal(snappedLined.y, 92);

    const snappedGrid = snapCoordinatesToPaperLines({ template: 'grid', backgroundType: 'paper', x: 95, y: 72, snapX: true });
    assert.equal(snappedGrid.snapped, true);
    assert.equal(snappedGrid.x, 84);
    assert.equal(snappedGrid.y, 56);

    const unsnappedPdf = snapCoordinatesToPaperLines({ template: 'lined', backgroundType: 'pdf', x: 111.7, y: 199.4 });
    assert.equal(unsnappedPdf.snapped, false);
    assert.equal(unsnappedPdf.x, 112);
    assert.equal(unsnappedPdf.y, 199);
});

test('getShapeSvgPath, detectSimpleGeometricShape und hitTestShape erkennen & treffen Formen zuverlässig', () => {
    assert.ok(getShapeSvgPath({ kind: 'line', x1: 10, y1: 10, x2: 120, y2: 40 }).startsWith('M 10.0 10.0 L 120.0 40.0'));
    assert.ok(getShapeSvgPath({ kind: 'arrow', x1: 0, y1: 0, x2: 100, y2: 0 }).includes('M '));
    assert.ok(getShapeSvgPath({ kind: 'rect', x1: 10, y1: 20, x2: 110, y2: 80 }).endsWith('Z'));
    assert.ok(getShapeSvgPath({ kind: 'ellipse', x1: 10, y1: 20, x2: 110, y2: 80 }).includes('A '));
    assert.ok(getShapeSvgPath({ kind: 'triangle', x1: 10, y1: 20, x2: 110, y2: 80 }).endsWith('Z'));

    const linePts = Array.from({ length: 12 }, (_, i) => [100 + i * 20, 200, 0.5]);
    const detectedLine = detectSimpleGeometricShape(linePts);
    assert.equal(detectedLine?.kind, 'line');

    const circlePts = Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return [300 + Math.cos(a) * 60, 300 + Math.sin(a) * 60, 0.5];
    });
    const detectedCircle = detectSimpleGeometricShape(circlePts);
    assert.equal(detectedCircle?.kind, 'ellipse');

    const rectPts = [
        [100, 100, 0.5], [200, 100, 0.5], [300, 100, 0.5],
        [300, 180, 0.5], [300, 240, 0.5],
        [200, 240, 0.5], [100, 240, 0.5],
        [100, 170, 0.5], [102, 102, 0.5],
    ];
    const detectedRect = detectSimpleGeometricShape(rectPts);
    assert.equal(detectedRect?.kind, 'rect');

    assert.equal(detectSimpleGeometricShape([[10, 10], [12, 12], [14, 12], [15, 13]]), null);

    assert.equal(hitTestShape({ kind: 'rect', x1: 100, y1: 100, x2: 200, y2: 180, width: 4 }, 150, 102, 12), true);
    assert.equal(hitTestShape({ kind: 'rect', x1: 100, y1: 100, x2: 200, y2: 180, width: 4 }, 150, 140, 10), false);
    assert.equal(hitTestShape({ kind: 'ellipse', x1: 100, y1: 100, x2: 200, y2: 200, width: 4 }, 200, 150, 12), true);
    assert.equal(hitTestShape({ kind: 'triangle', x1: 100, y1: 100, x2: 200, y2: 200, width: 4 }, 150, 200, 12), true);
});

test('Lasso-Polygon-Auswahl, Bounds-Berechnung und Gruppenverschiebung arbeiten exakt', () => {
    const squarePoly = [[80, 80], [260, 80], [260, 260], [80, 260]];
    assert.equal(pointInPolygon(150, 150, squarePoly), true);
    assert.equal(pointInPolygon(40, 40, squarePoly), false);

    const page = {
        ...createNotePage({ id: 'pg_lasso', pageIndex: 0 }),
        strokes: [
            { id: 'st_in', points: [[120, 120, 0.5], [180, 140, 0.5]], width: 4 },
            { id: 'st_out', points: [[400, 400, 0.5], [460, 420, 0.5]], width: 4 },
        ],
        shapes: [
            { id: 'sh_in', kind: 'rect', x1: 100, y1: 160, x2: 180, y2: 220, width: 3 },
        ],
        textBoxes: [
            { id: 'tb_in', x: 100, y: 100, w: 120, h: 60, text: 'Drin' },
        ],
        images: [
            { id: 'im_out', x: 500, y: 500, w: 200, h: 150 },
        ],
        stickers: [
            { id: 'stk_in', x: 140, y: 140, w: 80, h: 80 },
        ],
        tapes: [
            { id: 'tp_in', x: 110, y: 120, w: 100, h: 30 },
        ],
    };

    const sel = selectPageItemsInLasso(page, squarePoly);
    assert.deepEqual(sel.strokeIds, ['st_in']);
    assert.deepEqual(sel.shapeIds, ['sh_in']);
    assert.deepEqual(sel.textBoxIds, ['tb_in']);
    assert.deepEqual(sel.imageIds, []);
    assert.deepEqual(sel.stickerIds, ['stk_in']);
    assert.deepEqual(sel.tapeIds, ['tp_in']);
    assert.equal(sel.count, 5);
    assert.ok(sel.bounds && sel.bounds.w > 0 && sel.bounds.h > 0);

    const boundsOnly = computeSelectionBounds(page, sel);
    assert.deepEqual(boundsOnly, sel.bounds);

    translateLassoSelectionOnPage(page, sel, 40, -20);
    assert.equal(page.strokes[0].points[0][0], 160);
    assert.equal(page.strokes[0].points[0][1], 100);
    assert.equal(page.strokes[1].points[0][0], 400);
    assert.equal(page.shapes[0].x1, 140);
    assert.equal(page.shapes[0].y1, 140);
    assert.equal(page.textBoxes[0].x, 140);
    assert.equal(page.stickers[0].y, 120);
    assert.equal(page.tapes[0].x, 150);
});

test('mergeNotebookDocs erhält Cover-Stile, Lesezeichen und Ebenen-Tombstones für Shapes/Images/Stickers/Tapes', () => {
    const doc = createNotebookDoc({ subjectId: 'sub_bio', coverStyleId: 'oxford' });
    assert.equal(doc.coverStyleId, 'oxford');
    assert.ok(HEFTER_COVER_STYLES.length >= 6);

    const basePage = createNotePage({ id: 'pg_layer', pageIndex: 0 });
    const devA = {
        id: 'doc_layers',
        subjectId: 'sub_bio',
        coverStyleId: 'crimson',
        updatedAt: 5000,
        pages: [{
            ...basePage,
            bookmarked: true,
            updatedAt: 5000,
            shapes: [{ id: 'sh_1', kind: 'rect', x1: 10, y1: 10, x2: 90, y2: 90, fillEnabled: true, updatedAt: 5000 }],
            images: [{ id: 'im_1', assetId: 'img_1', x: 100, y: 100, w: 200, h: 150, cropRect: { top: 8, right: 0, bottom: 4, left: 0 }, updatedAt: 5000 }],
            deletedShapeIds: ['sh_del'],
            deletedImageIds: [],
            deletedStickerIds: ['stk_del'],
            deletedTapeIds: [],
        }],
    };
    const devB = {
        id: 'doc_layers',
        subjectId: 'sub_bio',
        coverStyleId: 'forest',
        updatedAt: 4500,
        pages: [{
            ...basePage,
            bookmarked: false,
            updatedAt: 4500,
            shapes: [{ id: 'sh_del', kind: 'line', x1: 0, y1: 0, x2: 50, y2: 50, updatedAt: 4200 }],
            stickers: [
                { id: 'stk_keep', presetId: 'sticky-note', x: 50, y: 50, updatedAt: 4500 },
                { id: 'stk_del', presetId: 'check-stamp', x: 80, y: 80, updatedAt: 4200 },
            ],
            tapes: [{ id: 'tp_1', x: 30, y: 40, w: 120, h: 32, updatedAt: 4500 }],
        }],
    };

    const merged = mergeNotebookDocs(devA, devB);
    assert.equal(merged.coverStyleId, 'crimson');
    assert.equal(merged.pages[0].bookmarked, true);
    assert.deepEqual(merged.pages[0].shapes.map((s) => s.id), ['sh_1']);
    assert.deepEqual(merged.pages[0].images.map((i) => i.id), ['im_1']);
    assert.deepEqual(merged.pages[0].stickers.map((s) => s.id), ['stk_keep']);
    assert.deepEqual(merged.pages[0].tapes.map((t) => t.id), ['tp_1']);
});

test('normalizeImageCropFractions rechnet Prozent- und Bruch-Crops sauber für den PDF-Export um', () => {
    assert.deepEqual(normalizeImageCropFractions({ top: 8, right: 12, bottom: 36, left: 4 }, { unit: 'percent' }), {
        top: 0.08,
        right: 0.12,
        bottom: 0.36,
        left: 0.04,
    });
    assert.deepEqual(normalizeImageCropFractions({ top: 0.25, right: 0.8, bottom: 0, left: 0.1 }, { unit: 'fraction' }), {
        top: 0.25,
        right: 0.45,
        bottom: 0,
        left: 0.1,
    });
    assert.deepEqual(normalizeImageCropFractions({ top: 20, right: 60, bottom: 0, left: 0 }, { unit: 'auto' }), {
        top: 0.2,
        right: 0.45,
        bottom: 0,
        left: 0,
    });
});

test('HEFTER_TEXT_FONTS & resolveTextBoxFontMeta unterstützen alle Schriftarten inkl. Fallback', () => {
    assert.ok(HEFTER_TEXT_FONTS.length >= 4);
    assert.ok(HEFTER_PEN_COLORS.some((c) => c.id === 'violet'));
    assert.equal(normalizeTextBoxFontFamily('handwriting'), 'handwriting');
    assert.equal(normalizeTextBoxFontFamily('mono'), 'mono');
    assert.equal(normalizeTextBoxFontFamily('unknown-font'), 'sans');

    const handMeta = resolveTextBoxFontMeta('handwriting');
    assert.equal(handMeta.id, 'handwriting');
    assert.equal(handMeta.pdfItalic, true);
    assert.equal(resolveTextBoxFontMeta('mono').pdfFont, 'courier');
});

test('splitStrokeAtPoint zerschneidet Vektorstrich am Radierpunkt in zwei saubere Teilstriche', () => {
    const lineStroke = {
        id: 'st_orig',
        tool: 'pen',
        penStyle: 'fountain',
        width: 4,
        colorId: 'ink',
        points: [
            [100, 200, 0.5],
            [150, 200, 0.5],
            [200, 200, 0.5],
            [250, 200, 0.5],
            [300, 200, 0.5],
        ],
    };
    const miss = splitStrokeAtPoint(lineStroke, 200, 260, 14);
    assert.equal(miss.hit, false);
    assert.equal(miss.survivingStrokes.length, 1);

    let seq = 0;
    const hit = splitStrokeAtPoint(lineStroke, 200, 200, 20, () => `st_split_${++seq}`);
    assert.equal(hit.hit, true);
    assert.equal(hit.removedStrokeId, 'st_orig');
    assert.equal(hit.survivingStrokes.length, 2);
    assert.ok(hit.survivingStrokes[0].points.every((p) => p[0] <= 180));
    assert.ok(hit.survivingStrokes[1].points.every((p) => p[0] >= 220));
    assert.ok(hit.survivingStrokes[0].pathData.startsWith('M '));
});

test('detectScribbleEraseGesture & findStrokesHitByPolyline erkennen Durchstreich-Zickzack zuverlässig', () => {
    const normalLine = [[50, 100], [90, 102], [130, 100], [170, 101], [210, 100]];
    assert.equal(detectScribbleEraseGesture(normalLine), false);

    const zigzag = [
        [100, 120], [175, 110], [105, 130], [180, 122], [102, 142],
        [178, 136], [108, 152], [172, 148], [112, 160], [170, 156],
    ];
    assert.equal(detectScribbleEraseGesture(zigzag), true);

    const strokes = [
        { id: 'st_hit', points: [[110, 135], [170, 135]], width: 4 },
        { id: 'st_safe', points: [[400, 400], [480, 400]], width: 4 },
    ];
    assert.deepEqual(findStrokesHitByPolyline(strokes, zigzag, 14), ['st_hit']);
});

test('Lineal/Geodreieck Winkel-Snap und Kanten-Projektion arbeiten präzise', () => {
    assert.equal(snapRulerAngle(43.2, 15, 3.5), 45);
    assert.equal(snapRulerAngle(21.4, 15, 3.5), 21.4);

    const ruler = { cx: 500, cy: 500, angleDeg: 0, length: 500, thickness: 80, mode: 'ruler', snapDistance: 32 };
    const snapTop = projectPointOntoRulerEdge(420, 448, ruler);
    assert.equal(snapTop.snapped, true);
    assert.equal(snapTop.edge, 'top');
    assert.equal(Math.round(snapTop.x), 420);
    assert.equal(Math.round(snapTop.y), 460);

    const noSnap = projectPointOntoRulerEdge(420, 350, ruler);
    assert.equal(noSnap.snapped, false);
});

test('Dreieck-Form-Erkennung, Endpunkt-Anker, Pinsel/Gestrichelt und neue Vorlagen funktionieren', () => {
    assert.ok(HEFTER_PAPER_TEMPLATES.some((t) => t.id === 'millimeter'));
    assert.ok(HEFTER_PAPER_TEMPLATES.some((t) => t.id === 'music'));
    assert.ok(HEFTER_PAPER_TEMPLATES.some((t) => t.id === 'flashcards'));
    assert.ok(HEFTER_PEN_STYLES.some((s) => s.id === 'brush'));
    assert.equal(getPaperLineMetrics('music', 'paper').supportsSnap, true);
    assert.deepEqual(resolvePageDimensions('landscape'), { width: A4_PAGE_HEIGHT, height: A4_PAGE_WIDTH });

    const triPts = [
        [200, 100], [235, 160], [270, 220],
        [210, 220], [130, 220],
        [165, 160], [202, 102],
    ];
    const detectedTri = detectSimpleGeometricShape(triPts);
    assert.equal(detectedTri?.kind, 'triangle');

    const snappedShape = snapShapeEndpointsToPage(
        { kind: 'line', x1: 105, y1: 104, x2: 292, y2: 198 },
        { shapes: [{ id: 's0', kind: 'line', x1: 100, y1: 100, x2: 300, y2: 200 }], strokes: [] },
        18
    );
    assert.equal(snappedShape.x1, 100);
    assert.equal(snappedShape.y1, 100);
    assert.equal(snappedShape.x2, 300);
    assert.equal(snappedShape.y2, 200);

    const dashed = getPerfectInkPath([[10, 10], [80, 10], [160, 10]], { strokePattern: 'dashed', size: 4 });
    const dotted = getPerfectInkPath([[10, 10], [80, 10], [160, 10]], { strokePattern: 'dotted', size: 4 });
    assert.ok(dashed.includes('M '));
    assert.ok(dotted.includes('A '));
});

test('Favoriten, Papierkorb-Ablauf und Seiten-Inhaltsverzeichnis werden sauber gemerged', () => {
    const now = 10_000_000_000;
    const doc = createNotebookDoc({
        subjectId: 'sub_d',
        pageOrientation: 'landscape',
        paperTheme: 'cream',
        readingDirection: 'horizontal',
        favorite: true,
    });
    assert.equal(doc.pages[0].width, A4_PAGE_HEIGHT);
    assert.equal(doc.paperTheme, 'cream');
    assert.equal(doc.readingDirection, 'horizontal');
    assert.equal(doc.favorite, true);

    const trashedDoc = { ...doc, trashed: true, trashedAt: now - 31 * 86400000 };
    assert.equal(isTrashExpired(trashedDoc, now, 30), true);
    assert.equal(getTrashDaysRemaining({ ...doc, trashed: true, trashedAt: now - 5 * 86400000 }, now, 30), 25);

    const restoredRemote = {
        ...doc,
        trashed: false,
        trashedAt: null,
        updatedAt: 5000,
        pages: [{ ...doc.pages[0], outlineTitle: 'Kapitel 1: Einführung', updatedAt: 5000 }],
    };
    const trashedLocal = {
        ...doc,
        trashed: true,
        trashedAt: 3000,
        updatedAt: 3000,
        pages: [{ ...doc.pages[0], outlineTitle: '', updatedAt: 3000 }],
    };
    const merged = mergeNotebookDocs(trashedLocal, restoredRemote);
    assert.equal(merged.trashed, false);
    assert.equal(merged.pages[0].outlineTitle, 'Kapitel 1: Einführung');
});

test('Phase 2 & 3: Epilogue-Font, Farbpaletten, Cover-Emojis und verschachtelte Ordner arbeiten exakt', () => {
    assert.ok(HEFTER_TEXT_FONTS.some((f) => f.id === 'epilogue'));
    assert.equal(normalizeTextBoxFontFamily('epilogue'), 'epilogue');
    assert.ok(HEFTER_COLOR_PALETTES.length >= 4);
    assert.ok(HEFTER_COVER_EMOJIS.includes('📐'));

    const docLocal = { ...createNotebookDoc({ subjectId: 'sub_math', coverEmoji: '📐' }), updatedAt: 4000 };
    const docRemote = { ...docLocal, coverEmoji: '🧪', updatedAt: 5500 };
    const mergedCover = mergeNotebookDocs(docLocal, docRemote);
    assert.equal(mergedCover.coverEmoji, '🧪');

    const root = createHefterFolder({ id: 'fld_k11', subjectId: 'sub_math', name: 'Klasse 11', sortOrder: 0 });
    const child = createHefterFolder({ id: 'fld_hj2', subjectId: 'sub_math', parentFolderId: 'fld_k11', name: 'Halbjahr 2', sortOrder: 1 });
    const leaf = createHefterFolder({ id: 'fld_ana', subjectId: 'sub_math', parentFolderId: 'fld_hj2', name: 'Analysis', sortOrder: 2 });
    const otherSub = createHefterFolder({ id: 'fld_phy', subjectId: 'sub_phy', name: 'Optik', sortOrder: 0 });

    const allFolders = [leaf, otherSub, child, root];
    const descendants = getDescendantFolderIds(allFolders, 'fld_k11');
    assert.deepEqual(Array.from(descendants).sort(), ['fld_ana', 'fld_hj2', 'fld_k11']);

    const orderedMath = getOrderedHefterFolders(allFolders, 'sub_math');
    assert.deepEqual(orderedMath.map((f) => [f.id, f.depth]), [
        ['fld_k11', 0],
        ['fld_hj2', 1],
        ['fld_ana', 2],
    ]);
});

test('Firestore v2 Split/Assemble, stripPageTransientInkPaths und deletedPageIds-Merge arbeiten verlustfrei', () => {
    const doc = createNotebookDoc({ subjectId: 'sub_bio', title: 'Zellbiologie', paperTemplate: 'grid' });
    const p1 = doc.pages[0];
    p1.outlineTitle = 'Aufbau';
    p1.bookmarked = true;
    p1.strokes = [{
        id: 'st_1',
        tool: 'pen',
        width: 4,
        points: [[10.14, 20.26, 0.512], [50.89, 25.44, 0.618]],
        pathData: 'M 10 20',
    }];
    const p2 = createNotePage({
        id: 'pg_2',
        pageIndex: 1,
        backgroundType: 'pdf',
        pdfSourceName: 'Script.pdf',
        pdfPageNumber: 1,
    });
    doc.pages.push(p2);
    doc.deletedPageIds = ['pg_deleted'];

    const { headerDoc, pageDocs } = splitNotebookForCloud(doc);
    assert.equal(headerDoc.schemaVersion, 2);
    assert.equal(headerDoc.pages, undefined);
    assert.deepEqual(headerDoc.pageOrder, [p1.id, 'pg_2']);
    assert.equal(headerDoc.pageCount, 2);
    assert.equal(headerDoc.firstPageOutlineTitle, 'Aufbau');
    assert.equal(headerDoc.hasPdfBackground, true);
    assert.equal(headerDoc.hasBookmarks, true);

    const stripped = stripPageTransientInkPaths(p1);
    assert.equal(stripped.strokes[0].pathData, undefined);
    assert.deepEqual(stripped.strokes[0].points[0], [10.1, 20.3, 0.51]);

    // Assemble in reversed order + include a tombstone page -> order & hydration must be restored
    const assembled = assembleNotebookFromCloud(headerDoc, [
        { ...pageDocs[1] },
        { ...createNotePage({ id: 'pg_deleted', pageIndex: 2 }) },
        { ...pageDocs[0] },
    ]);
    assert.deepEqual(assembled.pages.map((p) => p.id), [p1.id, 'pg_2']);
    assert.ok(assembled.pages[0].strokes[0].pathData.startsWith('M '));

    // Merge with deletedPageIds removes page even if present in remote
    const localWithTombstone = {
        ...doc,
        updatedAt: 5000,
        pages: [p1],
        deletedPageIds: ['pg_2'],
    };
    const remoteWithoutTombstone = {
        ...doc,
        updatedAt: 4000,
        pages: [p1, p2],
        deletedPageIds: [],
    };
    const merged = mergeNotebookDocs(localWithTombstone, remoteWithoutTombstone);
    assert.deepEqual(merged.pages.map((p) => p.id), [p1.id]);
    assert.ok(merged.deletedPageIds.includes('pg_2'));
});

test('Delta-basiertes Undo & Redo für Einzelseiten und Seitenstruktur stellt pathData sauber wieder her', () => {
    const doc = createNotebookDoc({ subjectId: 'sub_math', title: 'Vektoren' });
    const page = doc.pages[0];
    const beforeSnap = snapshotPageState(page);
    assert.equal(beforeSnap.strokes.length, 0);

    page.strokes.push({
        id: 'st_delta_1',
        tool: 'pen',
        width: 4,
        points: [[20, 30, 0.5], [80, 40, 0.6]],
        pathData: 'M 20 30 L 80 40',
    });
    const afterSnap = snapshotPageState(page);
    assert.equal(afterSnap.strokes[0].pathData, undefined);

    const pageCmd = createPageDeltaCommand(page.id, beforeSnap, afterSnap);
    assert.equal(pageCmd.kind, 'page');

    const undoRes = applyDeltaCommand(doc, pageCmd, 'undo');
    assert.equal(undoRes.applied, true);
    assert.deepEqual(undoRes.changedPageIds, [page.id]);
    assert.equal(doc.pages[0].strokes.length, 0);

    const redoRes = applyDeltaCommand(doc, pageCmd, 'redo');
    assert.equal(redoRes.applied, true);
    assert.equal(doc.pages[0].strokes.length, 1);
    assert.ok(doc.pages[0].strokes[0].pathData.startsWith('M '));

    // Structure delta command
    const beforePages = [snapshotPageState(doc.pages[0])];
    const addedPage = createNotePage({ id: 'pg_extra', pageIndex: 1 });
    const afterPages = [snapshotPageState(doc.pages[0]), addedPage];
    const structCmd = createStructureDeltaCommand(beforePages, afterPages);

    doc.pages.push(addedPage);
    assert.equal(applyDeltaCommand(doc, structCmd, 'undo').applied, true);
    assert.equal(doc.pages.length, 1);
    assert.equal(applyDeltaCommand(doc, structCmd, 'redo').applied, true);
    assert.equal(doc.pages.length, 2);
});

test('createHefterLocalStore v2 Blob-CRUD, Legacy-Asset-Fallback und Blob/DataURL-Konvertierung arbeiten sauber', async () => {
    const sampleDataUrl = 'data:image/png;base64,' + Buffer.from('binary-png-payload').toString('base64');
    const blob = await dataUrlToBlobAsync(sampleDataUrl);
    assert.ok(blob instanceof Blob);
    const backToDataUrl = await blobToDataUrlAsync(blob);
    assert.equal(backToDataUrl, sampleDataUrl);

    const store = createHefterLocalStore('test_blob_db');
    await store.setBlob('asset_ast_bin', blob);
    const storedBlob = await store.getBlob('asset_ast_bin');
    assert.ok(storedBlob instanceof Blob);

    const assetRec = await store.getAssetRecord('ast_bin');
    assert.equal(assetRec.assetId, 'ast_bin');
    assert.ok(assetRec.blob instanceof Blob);

    await store.deleteBlob('asset_ast_bin');
    assert.equal(await store.getAssetRecord('ast_bin'), null);

    // Legacy fallback from kv store
    await store.setJson('hefter_asset:ast_legacy', { assetId: 'ast_legacy', dataUrl: sampleDataUrl });
    const legacyRec = await store.getAssetRecord('ast_legacy');
    assert.equal(legacyRec.dataUrl, sampleDataUrl);
});

test('transformLassoSelectionOnPage und reorderEntityInPageList skalieren, rotieren und sortieren Ebenen exakt', () => {
    const page = {
        ...createNotePage({ id: 'pg_t', pageIndex: 0 }),
        strokes: [{ id: 'st_1', tool: 'pen', width: 4, points: [[150, 100, 0.5], [150, 150, 0.5]] }],
        shapes: [{ id: 'sh_1', kind: 'line', x1: 120, y1: 100, x2: 180, y2: 100 }],
        textBoxes: [{ id: 'tb_1', x: 100, y: 100, w: 100, h: 40, fontSize: 20, text: 'Box' }],
        images: [{ id: 'im_1', x: 100, y: 100, w: 100, h: 80, rotation: 0 }],
    };
    const sel = {
        strokeIds: ['st_1'],
        shapeIds: ['sh_1'],
        textBoxIds: ['tb_1'],
        imageIds: ['im_1'],
        stickerIds: [],
        tapeIds: [],
    };
    const snap = captureLassoSelectionSnapshot(page, sel);
    transformLassoSelectionOnPage(page, sel, {
        centerX: 150,
        centerY: 140,
        scaleX: 2,
        scaleY: 2,
        angleRad: Math.PI / 2,
        initialSnapshot: snap,
    });

    // Point (150, 100) relative to (150, 140) is (0, -40); scaled 2x -> (0, -80); rotated +90deg -> (80, 0) -> (230, 140)
    assert.equal(page.strokes[0].points[0][0], 230);
    assert.equal(page.strokes[0].points[0][1], 140);
    assert.equal(page.strokes[0].width, 8);
    assert.equal(page.textBoxes[0].fontSize, 40);
    assert.equal(page.images[0].rotation, 90);

    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    assert.deepEqual(reorderEntityInPageList(items, 'a', 'front').map((x) => x.id), ['b', 'c', 'a']);
    assert.deepEqual(reorderEntityInPageList(items, 'c', 'back').map((x) => x.id), ['c', 'a', 'b']);
    assert.deepEqual(reorderEntityInPageList(items, 'a', 'forward').map((x) => x.id), ['b', 'a', 'c']);
    assert.deepEqual(reorderEntityInPageList(items, 'c', 'backward').map((x) => x.id), ['a', 'c', 'b']);
});

test('Scanner 4-Ecken-Perspektive, Homographie und Schatten-Normalisierung arbeiten deterministisch', () => {
    const def = getDefaultScanCorners();
    assert.deepEqual(def.tl, { x: 0.05, y: 0.05 });

    const clamped = clampScanCorners({ tl: { x: -0.4, y: 1.8 }, br: { x: 'bad', y: 0.9 } });
    assert.deepEqual(clamped.tl, { x: 0, y: 1 });
    assert.deepEqual(clamped.br, { x: 0.95, y: 0.9 });

    const H = computeHomographyMatrix(
        [[0, 0], [100, 0], [100, 100], [0, 100]],
        [[10, 20], [210, 20], [210, 220], [10, 220]]
    );
    assert.ok(Array.isArray(H) && H.length === 9);
    const [tx, ty] = applyHomography(H, 50, 50);
    assert.ok(Math.abs(tx - 110) < 0.01);
    assert.ok(Math.abs(ty - 120) < 0.01);

    // 4x4 gradient image warped using full normalized corners
    const srcW = 4, srcH = 4;
    const src = new Uint8ClampedArray(srcW * srcH * 4);
    for (let y = 0; y < srcH; y++) {
        for (let x = 0; x < srcW; x++) {
            const idx = (y * srcW + x) * 4;
            src[idx] = x * 60;
            src[idx + 1] = y * 60;
            src[idx + 2] = 128;
            src[idx + 3] = 255;
        }
    }
    const warped = warpImageDataPerspective(
        src,
        srcW,
        srcH,
        { tl: { x: 0, y: 0 }, tr: { x: 1, y: 0 }, br: { x: 1, y: 1 }, bl: { x: 0, y: 1 } },
        4,
        4
    );
    assert.equal(warped.length, 64);
    assert.equal(warped[0], 0);
    assert.equal(warped[(3 * 4 + 3) * 4], 180);

    // Shadow illumination normalization brightens darker shaded region uniformly toward paper white
    const w = 16, h = 16;
    const shadowed = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const paperVal = x < 8 ? 140 : 230;
            shadowed[idx] = paperVal;
            shadowed[idx + 1] = paperVal;
            shadowed[idx + 2] = paperVal;
            shadowed[idx + 3] = 255;
        }
    }
    normalizeScanIllumination(shadowed, w, h);
    assert.ok(shadowed[0] > 190);
});

test('Drive Sync unterstützt Blobs, asBlobOnly-Downloads und pdf-source Queue-Uploads', async () => {
    const pdfBytes = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]); // %PDF-1.4
    const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
    const capturedBodies = [];

    const mockFetch = async (url, opts = {}) => {
        if (url.includes('spaces=appDataFolder')) {
            return { ok: true, json: async () => ({ files: [] }) };
        }
        if (url.includes('uploadType=multipart')) {
            capturedBodies.push(Buffer.from(opts.body).toString('utf8'));
            return { ok: true, json: async () => ({ id: 'drv_pdf_src_1', name: 'schooly_src_pdfsrc_1.pdf' }) };
        }
        if (url.includes('alt=media')) {
            return {
                ok: true,
                headers: { get: () => 'application/pdf' },
                arrayBuffer: async () => pdfBytes.buffer,
            };
        }
        return { ok: false, status: 404, text: async () => '' };
    };

    const summary = await processDriveSyncQueue(
        [{ op: 'upload', assetId: 'pdfsrc_1', kind: 'pdf-source' }],
        {
            accessToken: 'tok_blob',
            getLocalAsset: async () => ({ assetId: 'pdfsrc_1', blob: pdfBlob }),
            fetchImpl: mockFetch,
            retryOptions: { maxAttempts: 1, baseDelayMs: 1, sleepFn: async () => {} },
        }
    );
    assert.equal(summary.succeeded, 1);
    assert.ok(capturedBodies[0].includes('"kind":"hefter-pdf-source"'));
    assert.ok(capturedBodies[0].includes('schooly_src_pdfsrc_1.pdf'));

    const dlBlobOnly = await downloadScanFromDriveAppData(
        'tok_blob',
        { driveFileId: 'drv_pdf_src_1', asBlobOnly: true },
        mockFetch
    );
    assert.equal(dlBlobOnly.dataUrl, '');
    assert.ok(dlBlobOnly.blob instanceof Blob);
    assert.equal(dlBlobOnly.mimeType, 'application/pdf');
});

test('createNotePage behält pdfSourceAssetId, pdfHiRes, paperTheme und orientation bei', () => {
    const pg = createNotePage({
        pageIndex: 4,
        backgroundType: 'pdf',
        pdfSourceAssetId: 'pdfsrc_abc',
        pdfPageNumber: 5,
        pdfHiRes: false,
        paperTheme: 'dark',
        orientation: 'landscape',
        width: A4_PAGE_HEIGHT,
        height: A4_PAGE_WIDTH,
    });
    assert.equal(pg.backgroundType, 'pdf');
    assert.equal(pg.pdfSourceAssetId, 'pdfsrc_abc');
    assert.equal(pg.pdfPageNumber, 5);
    assert.equal(pg.pdfHiRes, false);
    assert.equal(pg.paperTheme, 'dark');
    assert.equal(pg.orientation, 'landscape');
    assert.equal(pg.width, A4_PAGE_HEIGHT);
    assert.equal(pg.height, A4_PAGE_WIDTH);
});
