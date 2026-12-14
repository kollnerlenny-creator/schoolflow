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
    normalizeTextBoxFontFamily,
    resolveTextBoxFontMeta,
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



