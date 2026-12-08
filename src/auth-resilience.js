// Pure authentication resilience, storage recovery, and persistence fallback helpers for Schooly

const PROPAGATE_IMMEDIATELY_CODES = new Set([
    'auth/invalid-credential',
    'auth/invalid-login-credentials',
    'auth/wrong-password',
    'auth/user-not-found',
    'auth/invalid-email',
    'auth/email-already-in-use',
    'auth/too-many-requests',
    'auth/user-disabled',
    'auth/weak-password',
    'auth/popup-closed-by-user',
    'auth/cancelled-popup-request',
    'auth/popup-blocked',
    'auth/unauthorized-domain',
    'auth/operation-not-allowed',
    'auth/account-exists-with-different-credential',
    'auth/network-request-failed'
]);

export function shouldImmediatelyPropagateAuthError(err) {
    const code = String(err?.code || '').toLowerCase();
    return PROPAGATE_IMMEDIATELY_CODES.has(code);
}

export function isStorageOrPersistenceError(err, { allowTimeout = true } = {}) {
    if (!err) return false;
    if (shouldImmediatelyPropagateAuthError(err)) return false;
    const name = String(err?.name || '').toLowerCase();
    const code = String(err?.code || '').toLowerCase();
    const msg = String(err?.message || '').toLowerCase();

    if (allowTimeout && code === 'deadline-exceeded') return true;
    return (
        code.includes('internal-error') ||
        name.includes('quota') ||
        err?.code === 22 ||
        err?.code === 1014 ||
        msg.includes('quota') ||
        msg.includes('exceeded') ||
        msg.includes('setitem') ||
        msg.includes('indexeddb') ||
        msg.includes('idb') ||
        msg.includes('persistence') ||
        msg.includes('storage')
    );
}

export function freeNonEssentialLocalStorageCache(storage, keepUid = '') {
    try {
        if (!storage || typeof storage.length !== 'number') return 0;
        const cleanKeepUid = String(keepUid || '').trim();
        const keysToDelete = [];

        for (let i = 0; i < storage.length; i++) {
            const k = storage.key(i);
            if (!k) continue;

            if (
                k.startsWith('sf_friend_subjects_') ||
                k.startsWith('sf_friend_avatar_') ||
                k.startsWith('sf_cached_friends_') ||
                k.startsWith('schoolflow_google_cache_') ||
                k === 'sf_cached_members' ||
                k === 'sf_apk_announcement' ||
                k === 'sf_notified_tasks' ||
                k === 'sf_notified_apk_ids'
            ) {
                keysToDelete.push(k);
                continue;
            }

            // Cached subjects/tasks from OTHER users can also eat up 5MB quota,
            // as long as that user has no unsynced offline ops.
            if (k.startsWith('sf_subjects_') || k.startsWith('sf_tasks_')) {
                const otherUid = k.startsWith('sf_subjects_')
                    ? k.slice('sf_subjects_'.length)
                    : k.slice('sf_tasks_'.length);
                if (otherUid && otherUid !== cleanKeepUid) {
                    let hasPending = false;
                    try {
                        const rawPending = storage.getItem('sf_pending_ops_' + otherUid);
                        if (rawPending) {
                            const parsed = JSON.parse(rawPending);
                            if (Array.isArray(parsed) && parsed.length > 0) hasPending = true;
                        }
                    } catch (_) {
                        hasPending = true;
                    }
                    if (!hasPending) keysToDelete.push(k);
                }
            }
        }

        for (const k of keysToDelete) {
            try { storage.removeItem(k); } catch (_) {}
        }
        return keysToDelete.length;
    } catch (_) {
        return 0;
    }
}

export function sanitizeStoredFirebaseAuthEntry(storage, apiKey) {
    try {
        if (!storage || !apiKey) return false;
        const authStorageKey = `firebase:authUser:${apiKey}:[DEFAULT]`;
        const raw = storage.getItem(authStorageKey);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !parsed.uid) {
            storage.removeItem(authStorageKey);
            return true;
        }
        return false;
    } catch (_) {
        try {
            const authStorageKey = `firebase:authUser:${apiKey}:[DEFAULT]`;
            storage.removeItem(authStorageKey);
            return true;
        } catch (__) {
            return false;
        }
    }
}

export function hasValidStoredAuthSession({ auth, apiKey, localStorageObj, sessionStorageObj } = {}) {
    try {
        if (auth && auth.currentUser && auth.currentUser.uid) return true;
        const key = apiKey ? `firebase:authUser:${apiKey}:[DEFAULT]` : '';
        if (key && localStorageObj && localStorageObj.getItem(key)) return true;
        if (key && sessionStorageObj && sessionStorageObj.getItem(key)) return true;
        return false;
    } catch (_) {
        return Boolean(auth && auth.currentUser && auth.currentUser.uid);
    }
}

export async function executeAuthWithResilience({
    auth,
    authOperation,
    setPersistenceFn,
    persistences = [],
    isInteractivePopup = false,
    timeoutMs = 20000,
    freeCacheFn = null,
    withTimeoutFn = null,
    probeStorageFn = null
} = {}) {
    if (!auth) {
        throw new Error('auth-not-initialized');
    }

    const runTimed = (promise, ms, label) => {
        if (typeof withTimeoutFn === 'function' && ms > 0) {
            return withTimeoutFn(promise, ms, label);
        }
        return promise;
    };

    // Synchronously verify/free localStorage BEFORE interactive popup so user-gesture stays valid
    if (typeof probeStorageFn === 'function') {
        try {
            probeStorageFn();
        } catch (_) {
            try { freeCacheFn?.(); } catch (__) {}
        }
    }

    try {
        if (isInteractivePopup) {
            // Interactive OAuth popups wait for user input/2FA -> never wrap in a short timeout
            return await authOperation();
        }
        return await runTimed(authOperation(), timeoutMs, 'auth-timeout');
    } catch (firstErr) {
        if (shouldImmediatelyPropagateAuthError(firstErr)) {
            throw firstErr;
        }

        const canRecover = isStorageOrPersistenceError(firstErr, { allowTimeout: !isInteractivePopup });
        if (!canRecover) {
            throw firstErr;
        }

        try { freeCacheFn?.(); } catch (_) {}

        // If Firebase already signed the user in before persistence write failed, salvage the active user
        if (auth?.currentUser && auth.currentUser.uid) {
            for (const p of persistences) {
                let timerId = null;
                try {
                    if (typeof setPersistenceFn === 'function') {
                        await Promise.race([
                            setPersistenceFn(auth, p),
                            new Promise((_, reject) => {
                                timerId = setTimeout(() => reject(new Error('persistence-timeout')), 3500);
                            })
                        ]);
                    }
                    if (timerId) clearTimeout(timerId);
                    break;
                } catch (_) {
                    if (timerId) clearTimeout(timerId);
                }
            }
            return { user: auth.currentUser, recoveredFromStorageError: true };
        }

        // Never auto-relaunch a popup asynchronously after user gesture expired — browser will block it
        if (isInteractivePopup) {
            throw firstErr;
        }

        let lastErr = firstErr;
        for (const p of persistences) {
            try {
                if (typeof setPersistenceFn === 'function') {
                    await runTimed(setPersistenceFn(auth, p), 4000, 'persistence-timeout');
                }
                return await runTimed(authOperation(), timeoutMs, 'auth-retry-timeout');
            } catch (retryErr) {
                lastErr = retryErr;
                if (shouldImmediatelyPropagateAuthError(retryErr)) {
                    throw retryErr;
                }
                if (auth?.currentUser && auth.currentUser.uid) {
                    return { user: auth.currentUser, recoveredFromStorageError: true };
                }
            }
        }
        throw lastErr;
    }
}
