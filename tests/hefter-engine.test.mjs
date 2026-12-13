import test from 'node:test';
import assert from 'node:assert/strict';
import {
    A4_PAGE_WIDTH,
    A4_PAGE_HEIGHT,
    createHefterFolder,
    createNotebookDoc,
    createNotePage,
    getPerfectInkPath,
    hitTestStroke,
    mergeNotebookDocs,
    normalizeHefterAccessConfig,
    resolveHefterAccess,
    createHefterLocalStore,
} from '../src/hefter-engine.js';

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
