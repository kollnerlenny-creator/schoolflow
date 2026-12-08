import test from 'node:test';
import assert from 'node:assert/strict';
import {
    shouldImmediatelyPropagateAuthError,
    isStorageOrPersistenceError,
    freeNonEssentialLocalStorageCache,
    sanitizeStoredFirebaseAuthEntry,
    hasValidStoredAuthSession,
    executeAuthWithResilience
} from '../src/auth-resilience.js';

function createMemoryStorage(initial = {}, { failKeysMatching = null } = {}) {
    const map = new Map(Object.entries(initial));
    return {
        get length() { return map.size; },
        key(idx) { return Array.from(map.keys())[idx] ?? null; },
        getItem(k) { return map.has(k) ? map.get(k) : null; },
        setItem(k, v) {
            if (failKeysMatching && failKeysMatching(k)) {
                const err = new Error('The quota has been exceeded.');
                err.name = 'QuotaExceededError';
                err.code = 22;
                throw err;
            }
            map.set(k, String(v));
        },
        removeItem(k) { map.delete(k); },
        dump() { return Object.fromEntries(map.entries()); }
    };
}

test('freeNonEssentialLocalStorageCache frees heavy caches without touching pending ops or active user data', () => {
    const storage = createMemoryStorage({
        'sf_pending_ops_u1': '[{"id":"op1"}]',
        'sf_pending_ops_u2': '[{"id":"op2"}]',
        'sf_subjects_u1': '[{"name":"Mathe"}]',
        'sf_subjects_u2': '[{"name":"Bio"}]',
        'sf_subjects_u3': '[{"name":"Chemie"}]',
        'sf_cached_friends_u1': '[{"uid":"f1"}]',
        'sf_friend_subjects_f1': '[{"id":"s1"}]',
        'sf_friend_avatar_f1': 'data:image/png;base64,AAA',
        'sf_cached_members': '[]',
        'schoolflow_google_cache_u1': '{}',
        'firebase:authUser:key1:[DEFAULT]': '{"uid":"u1"}'
    });

    const removed = freeNonEssentialLocalStorageCache(storage, 'u1');
    assert.ok(removed >= 6);
    const left = storage.dump();
    assert.ok(left['sf_pending_ops_u1']);
    assert.ok(left['sf_pending_ops_u2']);
    assert.ok(left['sf_subjects_u1']);
    assert.ok(left['sf_subjects_u2']); // preserved because u2 has pending ops
    assert.equal(left['sf_subjects_u3'], undefined); // cleared because inactive & no pending ops
    assert.equal(left['sf_cached_friends_u1'], undefined);
    assert.equal(left['sf_friend_subjects_f1'], undefined);
    assert.equal(left['sf_friend_avatar_f1'], undefined);
    assert.ok(left['firebase:authUser:key1:[DEFAULT]']);
});

test('sanitizeStoredFirebaseAuthEntry removes corrupted JSON while preserving valid user entries', () => {
    const corrupt = createMemoryStorage({
        'firebase:authUser:APIKEY:[DEFAULT]': '{not-valid-json'
    });
    assert.equal(sanitizeStoredFirebaseAuthEntry(corrupt, 'APIKEY'), true);
    assert.equal(corrupt.getItem('firebase:authUser:APIKEY:[DEFAULT]'), null);

    const valid = createMemoryStorage({
        'firebase:authUser:APIKEY:[DEFAULT]': '{"uid":"abc123"}'
    });
    assert.equal(sanitizeStoredFirebaseAuthEntry(valid, 'APIKEY'), false);
    assert.equal(valid.getItem('firebase:authUser:APIKEY:[DEFAULT]'), '{"uid":"abc123"}');
});

test('hasValidStoredAuthSession detects active auth.currentUser, localStorage, or sessionStorage', () => {
    assert.equal(hasValidStoredAuthSession({ auth: { currentUser: { uid: 'u1' } } }), true);
    assert.equal(
        hasValidStoredAuthSession({
            auth: { currentUser: null },
            apiKey: 'K1',
            sessionStorageObj: createMemoryStorage({ 'firebase:authUser:K1:[DEFAULT]': '{"uid":"u1"}' })
        }),
        true
    );
    assert.equal(
        hasValidStoredAuthSession({
            auth: { currentUser: null },
            apiKey: 'K1',
            localStorageObj: createMemoryStorage({}),
            sessionStorageObj: createMemoryStorage({})
        }),
        false
    );
});

test('executeAuthWithResilience falls back across persistence layers on QuotaExceededError and stops on wrong password', async () => {
    let activePersistence = 'local';
    let freeCalled = 0;
    const auth = { currentUser: null };

    const cred = await executeAuthWithResilience({
        auth,
        persistences: ['indexeddb', 'session', 'memory'],
        setPersistenceFn: async (_a, p) => { activePersistence = p; },
        freeCacheFn: () => { freeCalled++; },
        authOperation: async () => {
            if (activePersistence === 'local') {
                const err = new Error('The quota has been exceeded.');
                err.name = 'QuotaExceededError';
                throw err;
            }
            return { user: { uid: 'u-ok' } };
        }
    });

    assert.equal(cred.user.uid, 'u-ok');
    assert.equal(activePersistence, 'indexeddb');
    assert.equal(freeCalled, 1);

    // Wrong password propagates immediately without retrying persistence layers
    let calls = 0;
    await assert.rejects(
        () => executeAuthWithResilience({
            auth,
            persistences: ['indexeddb', 'session', 'memory'],
            setPersistenceFn: async () => { calls++; },
            authOperation: async () => {
                const err = new Error('bad');
                err.code = 'auth/wrong-password';
                throw err;
            }
        }),
        (err) => err.code === 'auth/wrong-password'
    );
    assert.equal(calls, 0);
});

test('executeAuthWithResilience salvages authenticated user when persistence write fails post-signin and never times out interactive popups', async () => {
    const auth = { currentUser: null };
    let persistenceUsed = null;
    const res = await executeAuthWithResilience({
        auth,
        isInteractivePopup: true,
        persistences: ['indexeddb', 'memory'],
        setPersistenceFn: async (_a, p) => { persistenceUsed = p; },
        withTimeoutFn: () => {
            throw new Error('withTimeout must not be called for interactive popup');
        },
        authOperation: async () => {
            auth.currentUser = { uid: 'popup-user' };
            const err = new Error('QuotaExceededError while persisting');
            err.name = 'QuotaExceededError';
            throw err;
        }
    });

    assert.equal(res.user.uid, 'popup-user');
    assert.equal(res.recoveredFromStorageError, true);
    assert.equal(persistenceUsed, 'indexeddb');
    assert.equal(shouldImmediatelyPropagateAuthError({ code: 'auth/popup-blocked' }), true);
    assert.equal(isStorageOrPersistenceError({ code: 'deadline-exceeded' }, { allowTimeout: false }), false);
});
