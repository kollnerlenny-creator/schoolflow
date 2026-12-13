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
} from '../src/hefter-engine.js';
import {
    uploadScanToDriveAppData,
    downloadScanFromDriveAppData,
    deleteScanFromDriveAppData,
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
