import test from 'node:test';
import assert from 'node:assert/strict';
import {
    sanitizeFirestoreValue,
    generateStableId,
    readPendingOps,
    writePendingOps,
    enqueuePendingOp,
    removePendingOpsByAck,
    mergeGradesWithOps,
    mergeReportCardWithOps,
    mergeSubjectsWithPendingOps,
    mergeTasksWithPendingOps,
    mergeConfigWithPendingOps,
    mergeExamScoresWithPendingOps,
    flushPendingOpsQueue,
    classifySyncError,
    isPermanentAuthInvalidationError,
    filterIncomingFriendRequests,
    countNotificationBadges,
    detectNewFriendNotifications,
    encodeFirestoreValue,
    encodeFirestoreFields,
    decodeFirestoreValue,
    decodeFirestoreDoc,
    fetchFirestoreDocRest,
    listFirestoreCollectionRest,
    writeFirestoreDocRest,
    deleteFirestoreDocRest
} from '../src/sync-engine.js';

function createMemoryStorage() {
    const map = new Map();
    return {
        getItem(key) {
            return map.has(key) ? map.get(key) : null;
        },
        setItem(key, value) {
            map.set(key, String(value));
        },
        removeItem(key) {
            map.delete(key);
        },
        clear() {
            map.clear();
        }
    };
}

test('sanitizeFirestoreValue strips undefined deeply and normalizes non-finite numbers and Dates', () => {
    const d = new Date('2026-11-26T10:00:00.000Z');
    const input = {
        name: 'Mathe',
        bad: undefined,
        nanVal: Number.NaN,
        infVal: Number.POSITIVE_INFINITY,
        zero: 0,
        createdAt: d,
        nested: {
            keep: true,
            drop: undefined
        },
        arr: [1, undefined, { a: 2, b: undefined }, Number.NEGATIVE_INFINITY]
    };

    const sanitized = sanitizeFirestoreValue(input);
    assert.deepEqual(sanitized, {
        name: 'Mathe',
        nanVal: null,
        infVal: null,
        zero: 0,
        createdAt: '2026-11-26T10:00:00.000Z',
        nested: { keep: true },
        arr: [1, { a: 2 }, null]
    });
    assert.equal('bad' in sanitized, false);
});

test('generateStableId returns distinct non-empty IDs', () => {
    const id1 = generateStableId('g');
    const id2 = generateStableId('g');
    assert.ok(id1 && id1.length > 8);
    assert.notEqual(id1, id2);
});

test('enqueuePendingOp coalesces repeated edits, delete/upsert pairs, and delete_subject cascades', () => {
    const storage = createMemoryStorage();
    const uid = 'user-1';

    const op1 = enqueuePendingOp(uid, {
        key: 'subject:subjects:sub-1',
        opType: 'upsert_subject',
        collName: 'subjects',
        subjectId: 'sub-1',
        data: { name: 'Mathe', grades: [] },
        updatedAt: 100
    }, storage);
    assert.ok(op1.opId);

    enqueuePendingOp(uid, {
        key: 'grade:subjects:sub-1:g-1',
        opType: 'upsert_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        gradeId: 'g-1',
        grade: { id: 'g-1', points: 11, date: '2026-11-20' },
        updatedAt: 200
    }, storage);

    // Edit same grade again -> replaces previous op for same key
    enqueuePendingOp(uid, {
        key: 'grade:subjects:sub-1:g-1',
        opType: 'upsert_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        gradeId: 'g-1',
        grade: { id: 'g-1', points: 14, date: '2026-11-20' },
        updatedAt: 300
    }, storage);

    let ops = readPendingOps(uid, storage);
    assert.equal(ops.length, 2);
    assert.equal(ops[1].grade.points, 14);

    // Deleting that grade cancels its un-flushed upsert and leaves a delete_grade tombstone
    enqueuePendingOp(uid, {
        key: 'grade-del:subjects:sub-1:g-1',
        opType: 'delete_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        gradeId: 'g-1',
        updatedAt: 400
    }, storage);

    ops = readPendingOps(uid, storage);
    assert.equal(ops.length, 2);
    assert.equal(ops[1].opType, 'delete_grade');

    // Deleting the parent subject removes all pending ops for sub-1 except delete_subject
    enqueuePendingOp(uid, {
        key: 'rc:subjects:sub-1:12/1',
        opType: 'set_report_card_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        halfYearKey: '12/1',
        points: 13,
        updatedAt: 450
    }, storage);

    enqueuePendingOp(uid, {
        key: 'subject-del:subjects:sub-1',
        opType: 'delete_subject',
        collName: 'subjects',
        subjectId: 'sub-1',
        updatedAt: 500
    }, storage);

    ops = readPendingOps(uid, storage);
    assert.equal(ops.length, 1);
    assert.equal(ops[0].opType, 'delete_subject');
});

test('removePendingOpsByAck removes matching opId only and preserves newer concurrent edits', () => {
    const storage = createMemoryStorage();
    const uid = 'user-2';

    const opA = enqueuePendingOp(uid, {
        key: 'grade:subjects:s1:g1',
        opType: 'upsert_grade',
        collName: 'subjects',
        subjectId: 's1',
        gradeId: 'g1',
        grade: { id: 'g1', points: 10 },
        updatedAt: 100
    }, storage);

    const opB = enqueuePendingOp(uid, {
        key: 'task:t1',
        opType: 'upsert_task',
        taskId: 't1',
        data: { title: 'Vokabeln', done: false },
        updatedAt: 101
    }, storage);

    // Simulate user editing g1 again while flush was in-flight
    enqueuePendingOp(uid, {
        key: 'grade:subjects:s1:g1',
        opType: 'upsert_grade',
        collName: 'subjects',
        subjectId: 's1',
        gradeId: 'g1',
        grade: { id: 'g1', points: 13 },
        updatedAt: 200
    }, storage);

    removePendingOpsByAck(uid, [
        { key: opA.key, opId: opA.opId },
        { key: opB.key, opId: opB.opId }
    ], storage);

    const remaining = readPendingOps(uid, storage);
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].key, 'grade:subjects:s1:g1');
    assert.equal(remaining[0].grade.points, 13);
});

test('mergeSubjectsWithPendingOps protects pending grades, report cards, deletes, and new subjects against stale cache/server snapshots', () => {
    const staleIncoming = [
        {
            id: 'sub-math',
            name: 'Mathe',
            grades: [
                { id: 'g-old', points: 9, date: '2026-10-01', type: 'mündlich', label: 'Test' },
                { id: 'g-del', points: 4, date: '2026-10-05', type: 'mündlich', label: 'HÜ' }
            ],
            reportCardGrades: { '11/1': 10 }
        },
        {
            id: 'sub-gone',
            name: 'Kunst',
            grades: []
        }
    ];

    const pendingOps = [
        {
            opId: '1',
            key: 'grade:subjects:sub-math:g-new',
            opType: 'upsert_grade',
            collName: 'subjects',
            subjectId: 'sub-math',
            gradeId: 'g-new',
            grade: { id: 'g-new', points: 15, date: '2026-11-26', type: 'schriftlich', label: 'Klausur' },
            updatedAt: 100
        },
        {
            opId: '2',
            key: 'grade-del:subjects:sub-math:g-del',
            opType: 'delete_grade',
            collName: 'subjects',
            subjectId: 'sub-math',
            gradeId: 'g-del',
            updatedAt: 110
        },
        {
            opId: '3',
            key: 'rc:subjects:sub-math:12/1',
            opType: 'set_report_card_grade',
            collName: 'subjects',
            subjectId: 'sub-math',
            halfYearKey: '12/1',
            points: 14,
            updatedAt: 120
        },
        {
            opId: '4',
            key: 'subject:subjects:sub-new',
            opType: 'upsert_subject',
            collName: 'subjects',
            subjectId: 'sub-new',
            data: { name: 'Informatik', isLK: true },
            updatedAt: 130
        },
        {
            opId: '5',
            key: 'subject-del:subjects:sub-gone',
            opType: 'delete_subject',
            collName: 'subjects',
            subjectId: 'sub-gone',
            updatedAt: 140
        }
    ];

    const merged = mergeSubjectsWithPendingOps(staleIncoming, pendingOps, 'subjects');
    assert.equal(merged.length, 2);

    const math = merged.find((s) => s.id === 'sub-math');
    assert.ok(math);
    assert.deepEqual(math.grades.map((g) => g.id), ['g-old', 'g-new']);
    assert.equal(math.reportCardGrades['11/1'], 10);
    assert.equal(math.reportCardGrades['12/1'], 14);

    const info = merged.find((s) => s.id === 'sub-new');
    assert.ok(info);
    assert.equal(info.name, 'Informatik');
    assert.equal(merged.some((s) => s.id === 'sub-gone'), false);
});

test('mergeTasksWithPendingOps, mergeConfigWithPendingOps, and mergeExamScoresWithPendingOps preserve pending edits', () => {
    const tasks = mergeTasksWithPendingOps(
        [
            { id: 't1', title: 'Alt', done: false },
            { id: 't2', title: 'Weg', done: true }
        ],
        [
            { opId: '1', key: 'task:t1', opType: 'upsert_task', taskId: 't1', data: { done: true }, updatedAt: 10 },
            { opId: '2', key: 'task-del:t2', opType: 'delete_task', taskId: 't2', updatedAt: 11 },
            { opId: '3', key: 'task:t3', opType: 'upsert_task', taskId: 't3', data: { title: 'Neu', done: false }, updatedAt: 12 }
        ]
    );
    assert.deepEqual(tasks, [
        { id: 't1', title: 'Alt', done: true },
        { id: 't3', title: 'Neu', done: false }
    ]);

    const config = mergeConfigWithPendingOps(
        { theme: 'light', timetable: { Mo: ['Mathe'], Di: ['Deutsch'] } },
        [
            { opId: '4', key: 'config:theme', opType: 'patch_config', data: { theme: 'dark' }, updatedAt: 20 },
            { opId: '5', key: 'config:timetable', opType: 'patch_config', data: { timetable: { Mo: ['Physik'] } }, updatedAt: 21 }
        ]
    );
    assert.deepEqual(config, {
        theme: 'dark',
        timetable: { Mo: ['Physik'], Di: ['Deutsch'] }
    });

    const scores = mergeExamScoresWithPendingOps({ abi1: 11 }, [
        { opId: '6', key: 'exam:scores', opType: 'set_exam_scores', data: { abi2: 14 }, updatedAt: 30 }
    ]);
    assert.deepEqual(scores, { abi1: 11, abi2: 14 });
});

test('flushPendingOpsQueue fetches fresh server subject doc and merges local grade without overwriting concurrent cross-device grade', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-sync';

    // Simulate Firestore in-memory store where Device A already wrote grade g_device_a
    const serverStore = new Map([
        ['users/uid-sync/subjects/sub-1', {
            name: 'Englisch',
            grades: [
                { id: 'g_device_a', points: 12, date: '2026-11-25', type: 'mündlich', label: 'Device A' }
            ],
            reportCardGrades: { '11/1': 11 }
        }]
    ]);

    // Meanwhile Device B locally queued grade g_device_b & config patch
    enqueuePendingOp(uid, {
        key: 'grade:subjects:sub-1:g_device_b',
        opType: 'upsert_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        gradeId: 'g_device_b',
        grade: { id: 'g_device_b', points: 15, date: '2026-11-26', type: 'schriftlich', label: 'Device B', extra: undefined },
        updatedAt: 200
    }, storage);

    enqueuePendingOp(uid, {
        key: 'rc:subjects:sub-1:12/1',
        opType: 'set_report_card_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        halfYearKey: '12/1',
        points: 13,
        updatedAt: 210
    }, storage);

    enqueuePendingOp(uid, {
        key: 'config:federalState',
        opType: 'patch_config',
        data: { federalState: 'Bayern', ignored: undefined },
        updatedAt: 220
    }, storage);

    const db = {};
    const doc = (_db, ...segments) => segments.join('/');
    const getDocFromServer = async (ref) => ({
        exists: () => serverStore.has(ref),
        data: () => serverStore.get(ref)
    });
    const setDoc = async (ref, data, opts) => {
        const existing = (opts && opts.merge && serverStore.get(ref)) || {};
        serverStore.set(ref, { ...existing, ...data });
    };
    const deleteDoc = async (ref) => {
        serverStore.delete(ref);
    };

    const result = await flushPendingOpsQueue(uid, {
        db,
        doc,
        setDoc,
        deleteDoc,
        getDocFromServer,
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid
    });

    assert.equal(result.flushed, 3);
    assert.equal(result.remaining, 0);
    assert.deepEqual(readPendingOps(uid, storage), []);

    const finalSubject = serverStore.get('users/uid-sync/subjects/sub-1');
    assert.equal(finalSubject.grades.length, 2);
    assert.deepEqual(finalSubject.grades.map((g) => g.id), ['g_device_a', 'g_device_b']);
    assert.equal('extra' in finalSubject.grades[1], false);
    assert.deepEqual(finalSubject.reportCardGrades, { '11/1': 11, '12/1': 13 });
    assert.deepEqual(serverStore.get('users/uid-sync/settings/config'), { federalState: 'Bayern' });
});

test('flushPendingOpsQueue defers failed network writes safely without losing outbox entries', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-offline-err';

    enqueuePendingOp(uid, {
        key: 'grade:subjects:sub-1:g-1',
        opType: 'upsert_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        gradeId: 'g-1',
        grade: { id: 'g-1', points: 14 },
        updatedAt: 100
    }, storage);

    const result = await flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        getDocFromServer: async () => {
            throw new Error('unavailable');
        },
        setDoc: async () => {},
        deleteDoc: async () => {},
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid
    });

    assert.equal(result.flushed, 0);
    assert.equal(result.remaining, 1);
    assert.equal(readPendingOps(uid, storage).length, 1);
});

test('flushPendingOpsQueue preserves mid-flight concurrent edits and keeps pending ops when offline', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-race';

    const op1 = enqueuePendingOp(uid, {
        key: 'task:t1',
        opType: 'upsert_task',
        taskId: 't1',
        data: { title: 'First', done: false },
        updatedAt: 100
    }, storage);

    // Offline -> returns without touching queue
    const offRes = await flushPendingOpsQueue(uid, {
        storage,
        isOnline: () => false,
        getCurrentUid: () => uid
    });
    assert.equal(offRes.flushed, 0);
    assert.equal(offRes.remaining, 1);

    // Online flush where a newer edit on task:t1 arrives while setDoc is in flight
    let wrotePayloads = [];
    const res = await flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        setDoc: async (_ref, data) => {
            wrotePayloads.push(data);
            if (wrotePayloads.length === 1) {
                enqueuePendingOp(uid, {
                    key: 'task:t1',
                    opType: 'upsert_task',
                    taskId: 't1',
                    data: { title: 'Updated Mid-Flight', done: true },
                    updatedAt: 200
                }, storage);
            }
        },
        deleteDoc: async () => {},
        getDocFromServer: async () => ({ exists: () => false }),
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid
    });

    // op1 was flushed, newer edit remained in storage (was NOT falsely acked!)
    assert.equal(res.flushed, 1);
    const remaining = readPendingOps(uid, storage);
    assert.equal(remaining.length, 1);
    assert.notEqual(remaining[0].opId, op1.opId);
    assert.equal(remaining[0].data.title, 'Updated Mid-Flight');

    // Clean writePendingOps empty removes key
    writePendingOps(uid, [], storage);
    assert.deepEqual(readPendingOps(uid, storage), []);
});

test('flushPendingOpsQueue times out stalled reads/writes cleanly without deadlocking future flushes', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-timeout';
    const serverStore = new Map([
        ['users/uid-timeout/subjects/sub-1', {
            name: 'Bio',
            grades: [{ id: 'g-existing', points: 11 }]
        }]
    ]);

    enqueuePendingOp(uid, {
        key: 'grade:subjects:sub-1:g-offline',
        opType: 'upsert_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        gradeId: 'g-offline',
        grade: { id: 'g-offline', points: 15 },
        updatedAt: 100
    }, storage);

    // 1st attempt: stalled socket (promise never resolves) -> must timeout & release lock!
    const stalledRes = await flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        getDocFromServer: () => new Promise(() => {}),
        setDoc: async () => {},
        deleteDoc: async () => {},
        readTimeoutMs: 25,
        writeTimeoutMs: 25,
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid
    });

    assert.equal(stalledRes.flushed, 0);
    assert.equal(stalledRes.remaining, 1);
    assert.equal(stalledRes.hadNetworkError, true);
    assert.equal(readPendingOps(uid, storage).length, 1);

    // 2nd attempt immediately after: network recovered -> succeeds cleanly (not deadlocked!)
    const recoveredRes = await flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        getDocFromServer: async (ref) => ({
            exists: () => serverStore.has(ref),
            data: () => serverStore.get(ref)
        }),
        setDoc: async (ref, data) => {
            const prev = serverStore.get(ref) || {};
            serverStore.set(ref, { ...prev, ...data });
        },
        deleteDoc: async () => {},
        readTimeoutMs: 1000,
        writeTimeoutMs: 1000,
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid
    });

    assert.equal(recoveredRes.flushed, 1);
    assert.equal(recoveredRes.remaining, 0);
    assert.deepEqual(
        serverStore.get('users/uid-timeout/subjects/sub-1').grades.map((g) => g.id),
        ['g-existing', 'g-offline']
    );
});

test('flushPendingOpsQueue flags auth errors distinctly so caller can force-refresh token', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-auth-err';
    enqueuePendingOp(uid, {
        key: 'task:t-auth',
        opType: 'upsert_task',
        taskId: 't-auth',
        data: { title: 'Test' },
        updatedAt: 100
    }, storage);

    const err = new Error('auth expired');
    err.code = 'permission-denied';

    const res = await flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        setDoc: async () => { throw err; },
        deleteDoc: async () => {},
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid
    });

    assert.equal(res.flushed, 0);
    assert.equal(res.remaining, 1);
    assert.equal(res.hadAuthError, true);
    assert.equal(res.hadNetworkError, false);
});

test('filterIncomingFriendRequests, countNotificationBadges, and detectNewFriendNotifications work deterministically', () => {
    const sample = [
        { id: 'fr_a', type: 'friend_request', fromUid: 'a', fromName: 'Alice', responded: false, read: false, createdAt: '2026-11-27T08:00:00.000Z' },
        { id: 'fr_b', type: 'friend_request', fromUid: 'b', fromName: 'Bob', responded: true, read: true, createdAt: '2026-11-27T07:00:00.000Z' },
        { id: 'fr_c', type: 'friend_request', fromUid: 'c', fromName: 'Clara', responded: false, read: true, createdAt: '2026-11-27T09:00:00.000Z' },
        { id: 'fa_d', type: 'friend_accepted', fromUid: 'd', fromName: 'Dan', read: false, createdAt: '2026-11-27T08:30:00.000Z' }
    ];

    const incoming = filterIncomingFriendRequests(sample);
    assert.deepEqual(incoming.map((n) => n.id), ['fr_c', 'fr_a']);

    // fr_a (unread + unresponded), fr_c (read but still unresponded request!), fa_d (unread) => 3 badges
    assert.equal(countNotificationBadges(sample), 3);

    // Initial load never fires toast bursts
    assert.deepEqual(detectNewFriendNotifications(sample, new Set(), true), []);

    // Subsequent live update detects only newly arrived unresponded requests, unread acceptances, or unread apk_update notices
    const seen = new Set(['fr_a', 'fr_b', 'fa_d']);
    const fresh = detectNewFriendNotifications(sample, seen, false);
    assert.deepEqual(fresh.map((n) => n.id), ['fr_c']);

    const withApk = [
        ...sample,
        { id: 'apk_123', type: 'apk_update', title: 'APK Update', message: 'Bitte neu installieren', read: false, createdAt: '2026-12-01T10:00:00.000Z' }
    ];
    assert.equal(countNotificationBadges(withApk), 4);
    const freshWithApk = detectNewFriendNotifications(withApk, seen, false);
    assert.deepEqual(freshWithApk.map((n) => n.id), ['fr_c', 'apk_123']);
});

test('flushPendingOpsQueue bypasses a hung pre-sleep flush when forceReset or maxFlushAgeMs is triggered', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-pwa-sleep';
    const serverStore = new Map([
        ['users/uid-pwa-sleep/subjects/sub-1', {
            name: 'Physik',
            grades: []
        }]
    ]);

    enqueuePendingOp(uid, {
        key: 'grade:subjects:sub-1:g-sleep',
        opType: 'upsert_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        gradeId: 'g-sleep',
        grade: { id: 'g-sleep', points: 14, date: '2026-11-27' },
        updatedAt: 100
    }, storage);

    // Simulate a pre-sleep flush frozen mid-network with a long timeout (still active!)
    const hungFlush = flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        getDocFromServer: () => new Promise(() => {}),
        setDoc: async () => {},
        deleteDoc: async () => {},
        readTimeoutMs: 5000,
        writeTimeoutMs: 5000,
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid
    });

    // When PWA wakes up / reconnects and calls forceReset: true, it must NOT wait on the frozen flush
    const resumedRes = await flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        forceReset: true,
        getDocFromServer: async (ref) => ({
            exists: () => serverStore.has(ref),
            data: () => serverStore.get(ref)
        }),
        setDoc: async (ref, data) => {
            const prev = serverStore.get(ref) || {};
            serverStore.set(ref, { ...prev, ...data });
        },
        deleteDoc: async () => {},
        readTimeoutMs: 1000,
        writeTimeoutMs: 1000,
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid
    });

    assert.equal(resumedRes.flushed, 1);
    assert.equal(resumedRes.remaining, 0);
    assert.deepEqual(
        serverStore.get('users/uid-pwa-sleep/subjects/sub-1').grades.map((g) => g.id),
        ['g-sleep']
    );

    // Wait for the old hung flush timeout only to ensure clean process exit without dangling timers
    const oldRes = await hungFlush;
    assert.equal(oldRes.flushed, 0);
});

test('flushPendingOpsQueue resets report card grades on server using deleteField under merge semantics', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-rc-reset';
    const DELETE_SENTINEL = Symbol('deleteField');

    const applyMerge = (target, patch) => {
        const next = { ...target };
        for (const [k, v] of Object.entries(patch || {})) {
            if (v === DELETE_SENTINEL) {
                delete next[k];
            } else if (v && typeof v === 'object' && !Array.isArray(v)) {
                next[k] = applyMerge(next[k] && typeof next[k] === 'object' ? next[k] : {}, v);
            } else {
                next[k] = v;
            }
        }
        return next;
    };

    const serverStore = new Map([
        ['users/uid-rc-reset/subjects/sub-1', {
            name: 'Mathe',
            reportCardGrades: { '11/1': 13, '11/2': 14 }
        }]
    ]);

    enqueuePendingOp(uid, {
        key: 'rc:subjects:sub-1:11/1',
        opType: 'set_report_card_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        halfYearKey: '11/1',
        points: null,
        updatedAt: 500
    }, storage);

    const res = await flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        deleteField: () => DELETE_SENTINEL,
        getDocFromServer: async (ref) => ({
            exists: () => serverStore.has(ref),
            data: () => serverStore.get(ref)
        }),
        setDoc: async (ref, data) => {
            const prev = serverStore.get(ref) || {};
            serverStore.set(ref, applyMerge(prev, data));
        },
        deleteDoc: async () => {},
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid
    });

    assert.equal(res.flushed, 1);
    assert.equal(res.remaining, 0);
    assert.deepEqual(serverStore.get('users/uid-rc-reset/subjects/sub-1').reportCardGrades, { '11/2': 14 });
});

test('encodeFirestoreFields and decodeFirestoreDoc round-trip complex Schooly subject/config documents', () => {
    const raw = {
        name: 'Mathematik',
        isLK: true,
        examWeight: 50,
        avgFloat: 12.75,
        abiType: null,
        grades: [
            { id: 'g1', points: 14, date: '2026-11-10', label: 'Klausur', pending: false }
        ],
        reportCardGrades: { '11/1': 13, '12/1': 14 }
    };

    const fields = encodeFirestoreFields(raw);
    assert.equal(fields.name.stringValue, 'Mathematik');
    assert.equal(fields.isLK.booleanValue, true);
    assert.equal(fields.examWeight.integerValue, '50');
    assert.equal(fields.avgFloat.doubleValue, 12.75);
    assert.equal(fields.abiType.nullValue, null);
    assert.equal(fields.grades.arrayValue.values.length, 1);
    assert.equal(fields.reportCardGrades.mapValue.fields['11/1'].integerValue, '13');

    const decoded = decodeFirestoreDoc({
        name: 'projects/gradeflow-637b7/databases/(default)/documents/users/u1/subjects/sub-mathe',
        fields
    });
    assert.deepEqual(decoded, { id: 'sub-mathe', ...raw });
});

test('Firestore REST helpers handle reads, paginated list, PATCH updateMask, DELETE, 404, and 401/403 auth errors', async () => {
    const restStore = new Map([
        ['users/u1/settings/config', { displayName: 'Jonas', userAvatar: '🎓', timetableSlotMeta: { A_mo_s1: { room: '101' } } }],
        ['users/u1/subjects/sub1', { name: 'Mathe', grades: [{ id: 'g1', points: 13 }], reportCardGrades: { '11/1': 12 } }],
        ['users/u1/subjects/sub2', { name: 'Deutsch', grades: [] }]
    ]);

    const mockFetch = async (url, init = {}) => {
        const authHdr = init?.headers?.Authorization || '';
        if (authHdr !== 'Bearer valid-token') {
            return new Response('Unauthorized', { status: 401 });
        }
        const parsed = new URL(url);
        const prefix = '/v1/projects/gradeflow-637b7/databases/(default)/documents/';
        const docPath = decodeURIComponent(parsed.pathname.slice(prefix.length));
        const method = String(init.method || 'GET').toUpperCase();

        if (method === 'GET') {
            if (docPath === 'users/u1/subjects') {
                const pageToken = parsed.searchParams.get('pageToken');
                const items = pageToken === 'p2'
                    ? [{ name: `projects/gradeflow-637b7/databases/(default)/documents/users/u1/subjects/sub2`, fields: encodeFirestoreFields(restStore.get('users/u1/subjects/sub2')) }]
                    : [{ name: `projects/gradeflow-637b7/databases/(default)/documents/users/u1/subjects/sub1`, fields: encodeFirestoreFields(restStore.get('users/u1/subjects/sub1')) }];
                return new Response(JSON.stringify({
                    documents: items,
                    nextPageToken: pageToken === 'p2' ? undefined : 'p2'
                }), { status: 200 });
            }
            if (!restStore.has(docPath)) {
                return new Response('Not found', { status: 404 });
            }
            return new Response(JSON.stringify({
                name: `projects/gradeflow-637b7/databases/(default)/documents/${docPath}`,
                fields: encodeFirestoreFields(restStore.get(docPath))
            }), { status: 200 });
        }

        if (method === 'PATCH') {
            const body = JSON.parse(init.body || '{}');
            const decodedFields = decodeFirestoreDoc({ fields: body.fields || {} }) || {};
            const masks = parsed.searchParams.getAll('updateMask.fieldPaths');
            const prev = restStore.get(docPath) || {};
            const next = { ...prev };
            for (const rawMask of masks) {
                const key = rawMask.replace(/^`|`$/g, '').replace(/\\`/g, '`');
                if (key in decodedFields) next[key] = decodedFields[key];
                else delete next[key];
            }
            if (masks.length === 0) {
                restStore.set(docPath, decodedFields);
            } else {
                restStore.set(docPath, next);
            }
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }

        if (method === 'DELETE') {
            if (!restStore.has(docPath)) return new Response('Not found', { status: 404 });
            restStore.delete(docPath);
            return new Response('{}', { status: 200 });
        }

        return new Response('Method Not Allowed', { status: 405 });
    };

    const missing = await fetchFirestoreDocRest({
        projectId: 'gradeflow-637b7',
        path: 'users/u1/abitur/scores',
        idToken: 'valid-token',
        fetchImpl: mockFetch
    });
    assert.deepEqual(missing, { exists: false, data: null });

    const cfg = await fetchFirestoreDocRest({
        projectId: 'gradeflow-637b7',
        path: 'users/u1/settings/config',
        idToken: 'valid-token',
        fetchImpl: mockFetch
    });
    assert.equal(cfg.exists, true);
    assert.equal(cfg.data.displayName, 'Jonas');

    const subs = await listFirestoreCollectionRest({
        projectId: 'gradeflow-637b7',
        collectionPath: 'users/u1/subjects',
        idToken: 'valid-token',
        fetchImpl: mockFetch
    });
    assert.deepEqual(subs.map((s) => s.id), ['sub1', 'sub2']);

    await writeFirestoreDocRest({
        projectId: 'gradeflow-637b7',
        path: 'users/u1/settings/config',
        data: { userAvatar: '', timetableSlotMeta: {} },
        merge: true,
        idToken: 'valid-token',
        fetchImpl: mockFetch
    });
    assert.equal(restStore.get('users/u1/settings/config').userAvatar, '');
    assert.deepEqual(restStore.get('users/u1/settings/config').timetableSlotMeta, {});

    await deleteFirestoreDocRest({
        projectId: 'gradeflow-637b7',
        path: 'users/u1/subjects/sub2',
        idToken: 'valid-token',
        fetchImpl: mockFetch
    });
    assert.equal(restStore.has('users/u1/subjects/sub2'), false);

    await assert.rejects(
        () => fetchFirestoreDocRest({
            projectId: 'gradeflow-637b7',
            path: 'users/u1/settings/config',
            idToken: 'expired-token',
            fetchImpl: mockFetch
        }),
        (err) => err.code === 'unauthenticated'
    );
});

test('flushPendingOpsQueue falls back automatically to Firestore REST API when SDK stalls or triggers INTERNAL ASSERTION FAILED', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-rest-fallback';
    const restStore = new Map([
        ['users/uid-rest-fallback/subjects/sub-1', {
            name: 'Physik',
            grades: [{ id: 'g-laptop', points: 13 }],
            reportCardGrades: { '11/1': 12, '11/2': 14 }
        }],
        ['users/uid-rest-fallback/settings/config', {
            displayName: 'Jonas',
            userAvatar: '🚀',
            timetableSlotMeta: { A_mo_sub1: { room: '204' }, A_di_sub1: { room: '205' } }
        }],
        ['users/uid-rest-fallback/tasks/t-del', { title: 'Alt' }]
    ]);

    const mockFetch = async (url, init = {}) => {
        const parsed = new URL(url);
        const prefix = '/v1/projects/gradeflow-637b7/databases/(default)/documents/';
        const docPath = decodeURIComponent(parsed.pathname.slice(prefix.length));
        const method = String(init.method || 'GET').toUpperCase();
        if (method === 'GET') {
            if (!restStore.has(docPath)) return new Response('Not found', { status: 404 });
            return new Response(JSON.stringify({
                name: `projects/gradeflow-637b7/databases/(default)/documents/${docPath}`,
                fields: encodeFirestoreFields(restStore.get(docPath))
            }), { status: 200 });
        }
        if (method === 'PATCH') {
            const body = JSON.parse(init.body || '{}');
            const decodedFields = decodeFirestoreDoc({ fields: body.fields || {} }) || {};
            const masks = parsed.searchParams.getAll('updateMask.fieldPaths');
            const prev = restStore.get(docPath) || {};
            const next = { ...prev };
            for (const rawMask of masks) {
                const key = rawMask.replace(/^`|`$/g, '').replace(/\\`/g, '`');
                if (key in decodedFields) next[key] = decodedFields[key];
                else delete next[key];
            }
            restStore.set(docPath, masks.length ? next : decodedFields);
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        if (method === 'DELETE') {
            restStore.delete(docPath);
            return new Response('{}', { status: 200 });
        }
        return new Response('Error', { status: 500 });
    };

    enqueuePendingOp(uid, {
        key: 'grade:subjects:sub-1:g-mobile',
        opType: 'upsert_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        gradeId: 'g-mobile',
        grade: { id: 'g-mobile', points: 15, date: '2026-12-07' },
        updatedAt: 100
    }, storage);
    enqueuePendingOp(uid, {
        key: 'rc:subjects:sub-1:11/1',
        opType: 'set_report_card_grade',
        collName: 'subjects',
        subjectId: 'sub-1',
        halfYearKey: '11/1',
        points: null,
        updatedAt: 110
    }, storage);
    enqueuePendingOp(uid, {
        key: 'task:t-new',
        opType: 'upsert_task',
        taskId: 't-new',
        data: { title: 'Mathe lernen', done: false },
        updatedAt: 120
    }, storage);
    enqueuePendingOp(uid, {
        key: 'task:t-del',
        opType: 'delete_task',
        taskId: 't-del',
        updatedAt: 130
    }, storage);
    enqueuePendingOp(uid, {
        key: 'cfg:userAvatar',
        opType: 'patch_config',
        data: { userAvatar: '' },
        updatedAt: 140
    }, storage);
    enqueuePendingOp(uid, {
        key: 'cfg:timetable',
        opType: 'patch_config',
        data: { timetableSlotMeta: { A_mo_sub1: { room: '204' } } },
        updatedAt: 150
    }, storage);
    enqueuePendingOp(uid, {
        key: 'exam_scores',
        opType: 'set_exam_scores',
        data: { P1: 14 },
        updatedAt: 160
    }, storage);

    let brokenFlag = false;
    const assertionErr = new Error('FIRESTORE (11.10.0) INTERNAL ASSERTION FAILED: Unexpected state');

    const res = await flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        getDocFromServer: () => new Promise(() => {}),
        setDoc: async () => { throw assertionErr; },
        deleteDoc: async () => { throw assertionErr; },
        readTimeoutMs: 20,
        writeTimeoutMs: 20,
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid,
        restConfig: {
            projectId: 'gradeflow-637b7',
            getIdToken: async () => 'tok-123',
            fetchImpl: mockFetch,
            isSdkBroken: () => brokenFlag,
            onSdkBroken: () => { brokenFlag = true; }
        }
    });

    assert.equal(brokenFlag, true);
    assert.equal(res.flushed, 7);
    assert.equal(res.remaining, 0);
    assert.deepEqual(readPendingOps(uid, storage), []);
    assert.deepEqual(restStore.get('users/uid-rest-fallback/subjects/sub-1').grades.map((g) => g.id), ['g-laptop', 'g-mobile']);
    assert.deepEqual(restStore.get('users/uid-rest-fallback/subjects/sub-1').reportCardGrades, { '11/2': 14 });
    assert.deepEqual(restStore.get('users/uid-rest-fallback/tasks/t-new'), { title: 'Mathe lernen', done: false });
    assert.equal(restStore.has('users/uid-rest-fallback/tasks/t-del'), false);
    assert.equal(restStore.get('users/uid-rest-fallback/settings/config').userAvatar, '');
    assert.deepEqual(restStore.get('users/uid-rest-fallback/settings/config').timetableSlotMeta, { A_mo_sub1: { room: '204' } });
    assert.deepEqual(restStore.get('users/uid-rest-fallback/abitur/scores'), { P1: 14 });

    // mergeConfigWithPendingOps also respects cfg:timetable slotMeta deletion while pending
    const mergedPendingCfg = mergeConfigWithPendingOps(
        { timetableSlotMeta: { A_mo_sub1: { room: '204' }, A_di_sub1: { room: '205' } } },
        [{ opId: '1', key: 'cfg:timetable', opType: 'patch_config', data: { timetableSlotMeta: { A_mo_sub1: { room: '204' } } }, updatedAt: 10 }]
    );
    assert.deepEqual(mergedPendingCfg.timetableSlotMeta, { A_mo_sub1: { room: '204' } });
});

test('classifySyncError never treats rest-token-timeout or auth/network-request-failed as auth invalidation', () => {
    const restTokenTimeout = Object.assign(new Error('rest-token-timeout'), { code: 'deadline-exceeded' });
    assert.deepEqual(classifySyncError(restTokenTimeout), { isAuth: false, isNetwork: true });
    assert.equal(isPermanentAuthInvalidationError(restTokenTimeout), false);

    const networkAuthErr = Object.assign(new Error('Firebase: Error (auth/network-request-failed).'), { code: 'auth/network-request-failed' });
    assert.deepEqual(classifySyncError(networkAuthErr), { isAuth: false, isNetwork: true });
    assert.equal(isPermanentAuthInvalidationError(networkAuthErr), false);

    const internalAuthErr = Object.assign(new Error('Firebase: Error (auth/internal-error).'), { code: 'auth/internal-error' });
    assert.deepEqual(classifySyncError(internalAuthErr), { isAuth: false, isNetwork: true });
    assert.equal(isPermanentAuthInvalidationError(internalAuthErr), false);

    const expiredTokenErr = Object.assign(new Error('Firebase: Error (auth/user-token-expired).'), { code: 'auth/user-token-expired' });
    assert.deepEqual(classifySyncError(expiredTokenErr), { isAuth: true, isNetwork: false });
    assert.equal(isPermanentAuthInvalidationError(expiredTokenErr), true);

    const http401 = Object.assign(new Error('UNAUTHENTICATED'), { code: 'unauthenticated', status: 401 });
    assert.deepEqual(classifySyncError(http401), { isAuth: true, isNetwork: false });
    assert.equal(isPermanentAuthInvalidationError(http401), true);
});

test('flushPendingOpsQueue recovers via REST force-refresh token when SDK throws stale unauthenticated error', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-sdk-stale-auth';

    enqueuePendingOp(uid, {
        key: 'task:t-1',
        opType: 'upsert_task',
        taskId: 't-1',
        data: { title: 'Klausur Mathe', done: false },
        updatedAt: 100
    }, storage);

    let refreshedCount = 0;
    const restWrites = [];
    const mockFetch = async (url, init = {}) => {
        const cleanUrl = String(url);
        const method = String(init.method || 'GET').toUpperCase();
        if (method === 'PATCH') {
            assert.equal(init.headers?.Authorization, 'Bearer fresh-token');
            restWrites.push(cleanUrl);
            return new Response(JSON.stringify({ name: cleanUrl }), { status: 200 });
        }
        return new Response('not found', { status: 404 });
    };

    const res = await flushPendingOpsQueue(uid, {
        db: {},
        doc: (_db, ...segments) => segments.join('/'),
        setDoc: async () => {
            const err = new Error('Missing or insufficient permissions');
            err.code = 'permission-denied';
            throw err;
        },
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid,
        restConfig: {
            projectId: 'gradeflow-637b7',
            getIdToken: async (forceRefresh) => {
                if (forceRefresh) refreshedCount++;
                return forceRefresh ? 'fresh-token' : 'stale-token';
            },
            fetchImpl: mockFetch
        }
    });

    assert.equal(refreshedCount, 1);
    assert.equal(res.flushed, 1);
    assert.equal(res.remaining, 0);
    assert.equal(res.hadAuthError, false);
    assert.equal(restWrites.length, 1);
});

test('flushPendingOpsQueue classifies REST token timeout as network deferral, not hadAuthError', async () => {
    const storage = createMemoryStorage();
    const uid = 'uid-token-timeout';

    enqueuePendingOp(uid, {
        key: 'task:t-timeout',
        opType: 'upsert_task',
        taskId: 't-timeout',
        data: { title: 'Test', done: false },
        updatedAt: 100
    }, storage);

    const res = await flushPendingOpsQueue(uid, {
        preferRest: true,
        storage,
        isOnline: () => true,
        getCurrentUid: () => uid,
        restConfig: {
            projectId: 'gradeflow-637b7',
            getIdToken: async () => {
                const err = new Error('rest-token-timeout');
                err.code = 'deadline-exceeded';
                throw err;
            },
            fetchImpl: async () => new Response('{}', { status: 200 })
        }
    });

    assert.equal(res.flushed, 0);
    assert.equal(res.remaining, 1);
    assert.equal(res.hadAuthError, false);
    assert.equal(res.hadNetworkError, true);
});

