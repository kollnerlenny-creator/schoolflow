// sync-engine.js — Durable Offline Outbox & Deterministic Multi-Device Sync Engine for Schooly

const PENDING_OPS_KEY_PREFIX = 'sf_pending_ops_';

export function getDefaultStorage() {
    try {
        if (typeof localStorage !== 'undefined') return localStorage;
    } catch (_) {}
    return null;
}

export function generateStableId(prefix = 'id') {
    try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            return crypto.randomUUID();
        }
    } catch (_) {}
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeFirestoreValue(val) {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'number') {
        return Number.isFinite(val) ? val : null;
    }
    if (typeof val !== 'object') return val;
    if (val instanceof Date) return val.toISOString();
    if (Array.isArray(val)) {
        const out = [];
        for (let i = 0; i < val.length; i++) {
            const sanitized = sanitizeFirestoreValue(val[i]);
            if (sanitized !== undefined) out.push(sanitized);
        }
        return out;
    }
    const out = {};
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = sanitizeFirestoreValue(val[k]);
        if (v !== undefined) out[k] = v;
    }
    return out;
}

function deepClone(val) {
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) return val.map(deepClone);
    const out = {};
    for (const k of Object.keys(val)) {
        out[k] = deepClone(val[k]);
    }
    return out;
}

export function readPendingOps(uid, storage = getDefaultStorage()) {
    if (!uid || !storage) return [];
    try {
        const raw = storage.getItem(PENDING_OPS_KEY_PREFIX + uid);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
        return [];
    }
}

export function writePendingOps(uid, ops, storage = getDefaultStorage()) {
    if (!uid || !storage) return false;
    try {
        if (!ops || ops.length === 0) {
            storage.removeItem(PENDING_OPS_KEY_PREFIX + uid);
        } else {
            storage.setItem(PENDING_OPS_KEY_PREFIX + uid, JSON.stringify(ops));
        }
        return true;
    } catch (_) {
        return false;
    }
}

export function enqueuePendingOp(uid, op, storage = getDefaultStorage()) {
    if (!uid || !op || !op.opType || !op.key) return null;
    const ops = readPendingOps(uid, storage);
    const now = Date.now();
    const normalizedOp = sanitizeFirestoreValue({
        ...op,
        opId: op.opId || generateStableId('op'),
        updatedAt: typeof op.updatedAt === 'number' ? op.updatedAt : now
    });

    let filtered = ops.filter((existing) => existing && existing.key !== normalizedOp.key);

    // If deleting a subject, discard earlier pending mutations for that same subject
    if (normalizedOp.opType === 'delete_subject') {
        filtered = filtered.filter((existing) => !(
            existing.collName === normalizedOp.collName &&
            existing.subjectId === normalizedOp.subjectId &&
            (
                existing.opType === 'upsert_subject' ||
                existing.opType === 'upsert_grade' ||
                existing.opType === 'delete_grade' ||
                existing.opType === 'set_report_card_grade'
            )
        ));
    }

    // Coalesce grade upsert vs delete on the same grade ID
    if (normalizedOp.opType === 'delete_grade' && normalizedOp.gradeId) {
        const upsertKey = `grade:${normalizedOp.collName}:${normalizedOp.subjectId}:${normalizedOp.gradeId}`;
        filtered = filtered.filter((existing) => existing.key !== upsertKey);
    } else if (normalizedOp.opType === 'upsert_grade' && normalizedOp.gradeId) {
        const deleteKey = `grade:${normalizedOp.collName}:${normalizedOp.subjectId}:${normalizedOp.gradeId}`;
        filtered = filtered.filter((existing) => existing.key !== deleteKey);
    }

    // Coalesce task upsert vs delete on same task ID
    if (normalizedOp.opType === 'delete_task' && normalizedOp.taskId) {
        filtered = filtered.filter((existing) => existing.key !== `task:${normalizedOp.taskId}`);
    } else if (normalizedOp.opType === 'upsert_task' && normalizedOp.taskId) {
        filtered = filtered.filter((existing) => existing.key !== `task:${normalizedOp.taskId}`);
    }

    filtered.push(normalizedOp);
    writePendingOps(uid, filtered, storage);
    return normalizedOp;
}

export function removePendingOpsByAck(uid, ackPairs, storage = getDefaultStorage()) {
    if (!uid || !Array.isArray(ackPairs) || ackPairs.length === 0) return;
    const ackMap = new Map(ackPairs.map((pair) => [pair.key, pair.opId]));
    const current = readPendingOps(uid, storage);
    const next = current.filter((op) => {
        if (!op || !ackMap.has(op.key)) return true;
        // Only remove if no newer edit overwrote this key while the flush was in flight
        return op.opId !== ackMap.get(op.key);
    });
    writePendingOps(uid, next, storage);
}

export function gradeMatchesFallback(grade, fallback) {
    if (!grade || !fallback) return false;
    if (fallback.id && grade.id && grade.id === fallback.id) return true;
    const pointsMatch = fallback.points !== undefined && fallback.points !== null
        ? Number(grade.points) === Number(fallback.points)
        : true;
    const dateMatch = !fallback.date || grade.date === fallback.date;
    const typeMatch = !fallback.type || grade.type === fallback.type;
    const labelMatch = (grade.label || '').trim() === (fallback.label || '').trim();
    return Boolean(pointsMatch && dateMatch && (labelMatch || typeMatch));
}

export function mergeGradesWithOps(baseGrades = [], subjectOps = []) {
    const grades = Array.isArray(baseGrades) ? deepClone(baseGrades) : [];
    const sortedOps = [...subjectOps].sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));

    for (const op of sortedOps) {
        if (op.opType === 'upsert_grade' && op.grade) {
            const gCopy = deepClone(op.grade);
            const idx = grades.findIndex((g) => g && g.id && gCopy.id && g.id === gCopy.id);
            if (idx !== -1) {
                grades[idx] = gCopy;
            } else {
                grades.push(gCopy);
            }
        } else if (op.opType === 'delete_grade') {
            let removed = false;
            const nextGrades = grades.filter((g) => {
                if (removed) return true;
                if (op.gradeId && g && g.id && g.id === op.gradeId) {
                    removed = true;
                    return false;
                }
                if (op.matchFallback && gradeMatchesFallback(g, op.matchFallback)) {
                    removed = true;
                    return false;
                }
                return true;
            });
            grades.length = 0;
            grades.push(...nextGrades);
        }
    }
    return grades;
}

export function mergeReportCardWithOps(baseReportCard = {}, subjectOps = []) {
    const rc = (baseReportCard && typeof baseReportCard === 'object') ? deepClone(baseReportCard) : {};
    const sortedOps = [...subjectOps].sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));
    for (const op of sortedOps) {
        if (op.opType === 'set_report_card_grade' && op.halfYearKey) {
            if (op.points === null || op.points === undefined) {
                delete rc[op.halfYearKey];
            } else {
                rc[op.halfYearKey] = op.points;
            }
        }
    }
    return rc;
}

export function mergeSubjectsWithPendingOps(incomingSubjects = [], pendingOps = [], collName = 'subjects') {
    const cloned = Array.isArray(incomingSubjects) ? deepClone(incomingSubjects) : [];
    const relevantOps = (Array.isArray(pendingOps) ? pendingOps : [])
        .filter((op) => op && op.collName === collName)
        .sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));

    if (relevantOps.length === 0) return cloned;

    const byId = new Map();
    for (const sub of cloned) {
        if (sub && sub.id) byId.set(sub.id, sub);
    }

    // 1. Apply subject creations/updates
    for (const op of relevantOps) {
        if (op.opType === 'upsert_subject' && op.subjectId && op.data) {
            const existing = byId.get(op.subjectId);
            if (existing) {
                byId.set(op.subjectId, {
                    ...existing,
                    ...deepClone(op.data),
                    id: op.subjectId,
                    grades: Array.isArray(existing.grades) ? existing.grades : (op.data.grades || []),
                    reportCardGrades: (existing.reportCardGrades && typeof existing.reportCardGrades === 'object')
                        ? existing.reportCardGrades
                        : (op.data.reportCardGrades || {})
                });
            } else {
                byId.set(op.subjectId, {
                    grades: [],
                    reportCardGrades: {},
                    examWeightByHalfYear: {},
                    ...deepClone(op.data),
                    id: op.subjectId
                });
            }
        }
    }

    // 2. Group grade and report card ops per subject
    const opsBySubject = new Map();
    for (const op of relevantOps) {
        if (
            op.subjectId &&
            (op.opType === 'upsert_grade' || op.opType === 'delete_grade' || op.opType === 'set_report_card_grade')
        ) {
            if (!opsBySubject.has(op.subjectId)) opsBySubject.set(op.subjectId, []);
            opsBySubject.get(op.subjectId).push(op);
        }
    }

    for (const [subjectId, subOps] of opsBySubject.entries()) {
        const sub = byId.get(subjectId);
        if (!sub) continue;
        sub.grades = mergeGradesWithOps(sub.grades || [], subOps);
        sub.reportCardGrades = mergeReportCardWithOps(sub.reportCardGrades || {}, subOps);
    }

    // 3. Apply subject deletions
    for (const op of relevantOps) {
        if (op.opType === 'delete_subject' && op.subjectId) {
            byId.delete(op.subjectId);
        }
    }

    return Array.from(byId.values());
}

export function mergeTasksWithPendingOps(incomingTasks = [], pendingOps = []) {
    const cloned = Array.isArray(incomingTasks) ? deepClone(incomingTasks) : [];
    const relevantOps = (Array.isArray(pendingOps) ? pendingOps : [])
        .filter((op) => op && (op.opType === 'upsert_task' || op.opType === 'delete_task'))
        .sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));

    if (relevantOps.length === 0) return cloned;

    const byId = new Map();
    for (const t of cloned) {
        if (t && t.id) byId.set(t.id, t);
    }

    for (const op of relevantOps) {
        if (op.opType === 'upsert_task' && op.taskId && op.data) {
            const existing = byId.get(op.taskId) || {};
            byId.set(op.taskId, {
                ...existing,
                ...deepClone(op.data),
                id: op.taskId
            });
        } else if (op.opType === 'delete_task' && op.taskId) {
            byId.delete(op.taskId);
        }
    }

    return Array.from(byId.values());
}

export function mergeConfigWithPendingOps(incomingConfig = {}, pendingOps = []) {
    const base = (incomingConfig && typeof incomingConfig === 'object') ? deepClone(incomingConfig) : {};
    const relevantOps = (Array.isArray(pendingOps) ? pendingOps : [])
        .filter((op) => op && op.opType === 'patch_config' && op.data)
        .sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));

    for (const op of relevantOps) {
        const patch = deepClone(op.data);
        if (patch.timetable && base.timetable) {
            base.timetable = { ...base.timetable, ...patch.timetable };
            delete patch.timetable;
        }
        if (patch.timetableWeekB && base.timetableWeekB) {
            base.timetableWeekB = { ...base.timetableWeekB, ...patch.timetableWeekB };
            delete patch.timetableWeekB;
        }
        if (op.key !== 'cfg:timetable' && patch.timetableSlotMeta && base.timetableSlotMeta) {
            base.timetableSlotMeta = { ...base.timetableSlotMeta, ...patch.timetableSlotMeta };
            delete patch.timetableSlotMeta;
        }
        Object.assign(base, patch);
    }
    return base;
}

export function mergeExamScoresWithPendingOps(incomingScores = {}, pendingOps = []) {
    const base = (incomingScores && typeof incomingScores === 'object') ? deepClone(incomingScores) : {};
    const relevantOps = (Array.isArray(pendingOps) ? pendingOps : [])
        .filter((op) => op && op.opType === 'set_exam_scores' && op.data)
        .sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));

    for (const op of relevantOps) {
        Object.assign(base, deepClone(op.data));
    }
    return base;
}

const FIRESTORE_REST_BASE = 'https://firestore.googleapis.com/v1';

function encodeFirestoreFieldPath(key) {
    const str = String(key);
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(str)) return str;
    return '`' + str.replace(/`/g, '\\`') + '`';
}

function buildFirestoreDocPath(projectId, path) {
    const cleanProj = encodeURIComponent(String(projectId || '').trim());
    const cleanPath = String(path || '')
        .split('/')
        .filter(Boolean)
        .map((seg) => encodeURIComponent(seg))
        .join('/');
    return `${FIRESTORE_REST_BASE}/projects/${cleanProj}/databases/(default)/documents/${cleanPath}`;
}

export function encodeFirestoreValue(val) {
    const sanitized = sanitizeFirestoreValue(val);
    if (sanitized === null || sanitized === undefined) {
        return { nullValue: null };
    }
    if (typeof sanitized === 'boolean') {
        return { booleanValue: sanitized };
    }
    if (typeof sanitized === 'number') {
        if (Number.isInteger(sanitized) && Number.isSafeInteger(sanitized)) {
            return { integerValue: String(sanitized) };
        }
        return { doubleValue: sanitized };
    }
    if (typeof sanitized === 'string') {
        return { stringValue: sanitized };
    }
    if (Array.isArray(sanitized)) {
        return {
            arrayValue: {
                values: sanitized.map((item) => encodeFirestoreValue(item))
            }
        };
    }
    if (typeof sanitized === 'object') {
        return {
            mapValue: {
                fields: encodeFirestoreFields(sanitized)
            }
        };
    }
    return { stringValue: String(sanitized) };
}

export function encodeFirestoreFields(obj) {
    const fields = {};
    if (!obj || typeof obj !== 'object') return fields;
    for (const [key, val] of Object.entries(obj)) {
        if (val === undefined) continue;
        fields[key] = encodeFirestoreValue(val);
    }
    return fields;
}

export function decodeFirestoreValue(val) {
    if (!val || typeof val !== 'object') return null;
    if ('nullValue' in val) return null;
    if ('booleanValue' in val) return Boolean(val.booleanValue);
    if ('integerValue' in val) {
        const parsed = Number(val.integerValue);
        return Number.isFinite(parsed) ? parsed : 0;
    }
    if ('doubleValue' in val) {
        const parsed = Number(val.doubleValue);
        return Number.isFinite(parsed) ? parsed : 0;
    }
    if ('stringValue' in val) return String(val.stringValue);
    if ('timestampValue' in val) return String(val.timestampValue);
    if ('referenceValue' in val) return String(val.referenceValue);
    if ('arrayValue' in val) {
        const arr = val.arrayValue?.values;
        return Array.isArray(arr) ? arr.map((item) => decodeFirestoreValue(item)) : [];
    }
    if ('mapValue' in val) {
        const fields = val.mapValue?.fields;
        const out = {};
        if (fields && typeof fields === 'object') {
            for (const [k, v] of Object.entries(fields)) {
                out[k] = decodeFirestoreValue(v);
            }
        }
        return out;
    }
    return null;
}

export function decodeFirestoreDoc(docJson) {
    if (!docJson || typeof docJson !== 'object') return null;
    const out = {};
    if (docJson.fields && typeof docJson.fields === 'object') {
        for (const [k, v] of Object.entries(docJson.fields)) {
            out[k] = decodeFirestoreValue(v);
        }
    }
    const nameStr = typeof docJson.name === 'string' ? docJson.name : '';
    const docId = nameStr ? decodeURIComponent(nameStr.split('/').pop() || '') : '';
    if (docId) {
        out.id = docId;
    }
    return out;
}

function createRestHttpError(status, message, fallbackCode) {
    const err = new Error(message || `Firestore REST error (${status})`);
    err.status = status;
    if (status === 401) err.code = 'unauthenticated';
    else if (status === 403) err.code = 'permission-denied';
    else if (status === 404) err.code = 'not-found';
    else if (status === 408 || status === 504) err.code = 'deadline-exceeded';
    else if (status === 429 || status >= 500) err.code = 'unavailable';
    else err.code = fallbackCode || 'unknown';
    return err;
}

async function fetchWithTimeout(fetchImpl, url, init, timeoutMs, label) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timer = null;
    try {
        const fetchPromise = fetchImpl(url, {
            ...init,
            signal: controller ? controller.signal : undefined
        });
        if (!timeoutMs || timeoutMs <= 0) {
            return await fetchPromise;
        }
        return await new Promise((resolve, reject) => {
            let settled = false;
            timer = setTimeout(() => {
                if (!settled) {
                    settled = true;
                    try { controller?.abort(); } catch (_) {}
                    const err = new Error(label);
                    err.code = 'deadline-exceeded';
                    reject(err);
                }
            }, timeoutMs);
            Promise.resolve(fetchPromise).then(
                (res) => {
                    if (!settled) {
                        settled = true;
                        clearTimeout(timer);
                        resolve(res);
                    }
                },
                (err) => {
                    if (!settled) {
                        settled = true;
                        clearTimeout(timer);
                        reject(err);
                    }
                }
            );
        });
    } finally {
        if (timer) clearTimeout(timer);
    }
}

export async function fetchFirestoreDocRest({
    projectId,
    path,
    idToken,
    fetchImpl = (typeof fetch === 'function' ? fetch : null),
    timeoutMs = 8000
}) {
    if (!projectId || !path || !idToken || !fetchImpl) {
        throw createRestHttpError(401, 'Missing REST auth or config', 'unauthenticated');
    }
    const url = buildFirestoreDocPath(projectId, path);
    const res = await fetchWithTimeout(fetchImpl, url, {
        method: 'GET',
        cache: 'no-store',
        headers: {
            'Authorization': `Bearer ${idToken}`
        }
    }, timeoutMs, 'rest-doc-read-timeout');

    if (res.status === 404) {
        return { exists: false, data: null };
    }
    if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw createRestHttpError(res.status, body || `HTTP ${res.status}`, 'unavailable');
    }
    const json = await res.json();
    const decoded = decodeFirestoreDoc(json);
    if (decoded) delete decoded.id;
    return {
        exists: true,
        data: decoded || {}
    };
}

export async function listFirestoreCollectionRest({
    projectId,
    collectionPath,
    idToken,
    fetchImpl = (typeof fetch === 'function' ? fetch : null),
    timeoutMs = 10000
}) {
    if (!projectId || !collectionPath || !idToken || !fetchImpl) {
        throw createRestHttpError(401, 'Missing REST auth or config', 'unauthenticated');
    }
    const baseUrl = buildFirestoreDocPath(projectId, collectionPath);
    const docs = [];
    let pageToken = '';
    for (let page = 0; page < 10; page++) {
        const params = new URLSearchParams({ pageSize: '300' });
        if (pageToken) params.set('pageToken', pageToken);
        const res = await fetchWithTimeout(fetchImpl, `${baseUrl}?${params.toString()}`, {
            method: 'GET',
            cache: 'no-store',
            headers: {
                'Authorization': `Bearer ${idToken}`
            }
        }, timeoutMs, 'rest-list-timeout');
        if (res.status === 404) {
            return [];
        }
        if (!res.ok) {
            const body = await res.text().catch(() => '');
            throw createRestHttpError(res.status, body || `HTTP ${res.status}`, 'unavailable');
        }
        const json = await res.json();
        if (Array.isArray(json?.documents)) {
            for (const docJson of json.documents) {
                const decoded = decodeFirestoreDoc(docJson);
                if (decoded && decoded.id) docs.push(decoded);
            }
        }
        if (!json?.nextPageToken) break;
        pageToken = json.nextPageToken;
    }
    return docs;
}

export async function writeFirestoreDocRest({
    projectId,
    path,
    data,
    merge = true,
    updateMaskPaths = null,
    idToken,
    fetchImpl = (typeof fetch === 'function' ? fetch : null),
    timeoutMs = 8000
}) {
    if (!projectId || !path || !idToken || !fetchImpl) {
        throw createRestHttpError(401, 'Missing REST auth or config', 'unauthenticated');
    }
    const cleanData = sanitizeFirestoreValue(data) || {};
    const fieldKeys = Array.isArray(updateMaskPaths)
        ? updateMaskPaths
        : (merge ? Object.keys(cleanData) : []);
    if (merge && fieldKeys.length === 0) {
        return { ok: true, skipped: true };
    }
    const params = new URLSearchParams();
    if (merge) {
        for (const fieldKey of fieldKeys) {
            params.append('updateMask.fieldPaths', encodeFirestoreFieldPath(fieldKey));
        }
    }
    const queryStr = params.toString();
    const url = buildFirestoreDocPath(projectId, path) + (queryStr ? `?${queryStr}` : '');
    const res = await fetchWithTimeout(fetchImpl, url, {
        method: 'PATCH',
        cache: 'no-store',
        headers: {
            'Authorization': `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            fields: encodeFirestoreFields(cleanData)
        })
    }, timeoutMs, 'rest-write-timeout');

    if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw createRestHttpError(res.status, body || `HTTP ${res.status}`, 'unavailable');
    }
    return { ok: true };
}

export async function deleteFirestoreDocRest({
    projectId,
    path,
    idToken,
    fetchImpl = (typeof fetch === 'function' ? fetch : null),
    timeoutMs = 8000
}) {
    if (!projectId || !path || !idToken || !fetchImpl) {
        throw createRestHttpError(401, 'Missing REST auth or config', 'unauthenticated');
    }
    const url = buildFirestoreDocPath(projectId, path);
    const res = await fetchWithTimeout(fetchImpl, url, {
        method: 'DELETE',
        cache: 'no-store',
        headers: {
            'Authorization': `Bearer ${idToken}`
        }
    }, timeoutMs, 'rest-delete-timeout');

    if (res.status === 404) {
        return { ok: true };
    }
    if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw createRestHttpError(res.status, body || `HTTP ${res.status}`, 'unavailable');
    }
    return { ok: true };
}

const activeFlushPromises = new Map();
const pendingReflushUids = new Set();

export function withTimeout(promise, timeoutMs, label = 'sync-timeout') {
    if (!timeoutMs || timeoutMs <= 0 || !promise || typeof promise.then !== 'function') {
        return Promise.resolve(promise);
    }
    return new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
            if (!settled) {
                settled = true;
                const err = new Error(label);
                err.code = 'deadline-exceeded';
                reject(err);
            }
        }, timeoutMs);
        Promise.resolve(promise).then(
            (val) => {
                if (!settled) {
                    settled = true;
                    clearTimeout(timer);
                    resolve(val);
                }
            },
            (err) => {
                if (!settled) {
                    settled = true;
                    clearTimeout(timer);
                    reject(err);
                }
            }
        );
    });
}

function isFirestoreAssertionMsg(err) {
    const msg = String(err?.message || err || '');
    return msg.includes('INTERNAL ASSERTION FAILED') || (msg.includes('FIRESTORE') && msg.includes('Unexpected state'));
}

export function isPermanentAuthInvalidationError(err) {
    const code = String(err?.code || '').toLowerCase();
    const msg = String(err?.message || '').toLowerCase();
    const status = Number(err?.status || 0);
    if (status === 401 || status === 403) return true;
    const permanentCodes = [
        'auth/user-token-expired',
        'auth/invalid-user-token',
        'auth/user-disabled',
        'auth/user-not-found',
        'auth/token-revoked',
        'auth/invalid-refresh-token',
        'auth/requires-recent-login',
        'auth/invalid-credential',
        'auth/null-user'
    ];
    if (permanentCodes.some((c) => code.includes(c))) return true;
    if (code === 'unauthenticated' || code === 'permission-denied' || code === 'firestore/unauthenticated' || code === 'firestore/permission-denied') {
        return true;
    }
    if (
        msg.includes('missing or insufficient permissions') ||
        msg.includes('invalid id token') ||
        msg.includes('firebase id token has expired') ||
        msg.includes('user-token-expired')
    ) {
        return true;
    }
    return false;
}

export function classifySyncError(err) {
    const code = String(err?.code || '').toLowerCase();
    const msg = String(err?.message || '').toLowerCase();
    const status = Number(err?.status || 0);

    // Network/timeout/transient errors MUST NEVER trigger false "Neu anmelden zum Sync" prompts
    // (e.g. 'rest-token-timeout', 'auth/network-request-failed', 'auth/internal-error', offline fetch failures).
    const isTransient =
        status === 408 ||
        status === 429 ||
        status >= 500 ||
        code.includes('unavailable') ||
        code.includes('deadline-exceeded') ||
        code.includes('aborted') ||
        code.includes('cancelled') ||
        code.includes('network-request-failed') ||
        code.includes('too-many-requests') ||
        code.includes('auth/internal-error') ||
        msg.includes('rest-token-timeout') ||
        msg.includes('offline') ||
        msg.includes('network') ||
        msg.includes('timeout') ||
        msg.includes('timed out') ||
        msg.includes('failed to get document') ||
        msg.includes('failed to fetch') ||
        msg.includes('fetch') ||
        msg.includes('abort') ||
        isFirestoreAssertionMsg(err);

    if (isTransient && status !== 401 && status !== 403) {
        return { isAuth: false, isNetwork: true };
    }

    const isAuth =
        isPermanentAuthInvalidationError(err) ||
        code.includes('unauthenticated') ||
        code.includes('permission-denied') ||
        msg.includes('missing or insufficient permissions') ||
        msg.includes('permission-denied');

    const isNetwork = !isAuth && isTransient;
    return { isAuth, isNetwork };
}

export async function flushPendingOpsQueue(uid, deps) {
    if (!uid || !deps) return { flushed: 0, remaining: readPendingOps(uid, deps?.storage).length, deferred: 0, hadAuthError: false, hadNetworkError: false };
    const storage = deps.storage || getDefaultStorage();
    if (deps.isOnline && !deps.isOnline()) {
        return { flushed: 0, remaining: readPendingOps(uid, storage).length, deferred: readPendingOps(uid, storage).length, hadAuthError: false, hadNetworkError: true };
    }
    if (deps.getCurrentUid && deps.getCurrentUid() !== uid) {
        return { flushed: 0, remaining: readPendingOps(uid, storage).length, deferred: readPendingOps(uid, storage).length, hadAuthError: true, hadNetworkError: false };
    }

    const maxFlushAgeMs = typeof deps.maxFlushAgeMs === 'number' ? deps.maxFlushAgeMs : 20000;
    const existingFlush = activeFlushPromises.get(uid);
    if (existingFlush) {
        const ageMs = Date.now() - existingFlush.startedAt;
        if (!deps.forceReset && ageMs < maxFlushAgeMs) {
            pendingReflushUids.add(uid);
            return existingFlush.promise;
        }
    }

    const readTimeoutMs = typeof deps.readTimeoutMs === 'number' ? deps.readTimeoutMs : 8000;
    const writeTimeoutMs = typeof deps.writeTimeoutMs === 'number' ? deps.writeTimeoutMs : 8000;
    const restConfig = deps.restConfig && deps.restConfig.projectId && typeof deps.restConfig.getIdToken === 'function'
        ? deps.restConfig
        : null;

    const getRestToken = async (forceRefresh = false) => {
        if (!restConfig) return '';
        return await withTimeout(restConfig.getIdToken(forceRefresh), 5000, 'rest-token-timeout');
    };

    const canUseRest = () => Boolean(restConfig);
    const shouldUseRestDirectly = () => Boolean(
        restConfig && (deps.preferRest || restConfig.isSdkBroken?.())
    );

    const smartReadDoc = async (segments, timeoutLabel) => {
        const docPath = segments.join('/');
        const { db, doc, getDoc, getDocFromServer } = deps;
        let forceTokenRefresh = false;
        const canSdkRead = Boolean(db && doc && (getDocFromServer || getDoc) && !shouldUseRestDirectly());
        if (canSdkRead) {
            try {
                const ref = doc(db, ...segments);
                const snap = getDocFromServer
                    ? await withTimeout(getDocFromServer(ref), readTimeoutMs, timeoutLabel)
                    : await withTimeout(getDoc(ref), readTimeoutMs, timeoutLabel);
                const exists = Boolean(snap && (typeof snap.exists === 'function' ? snap.exists() : snap.exists));
                return { exists, data: exists ? (snap.data() || {}) : null };
            } catch (sdkErr) {
                if (isFirestoreAssertionMsg(sdkErr)) {
                    restConfig?.onSdkBroken?.(sdkErr);
                }
                const cls = classifySyncError(sdkErr);
                if (!canUseRest()) throw sdkErr;
                if (cls.isAuth) forceTokenRefresh = true;
            }
        }
        if (!canUseRest()) {
            return { exists: false, data: null };
        }
        let idToken = await getRestToken(forceTokenRefresh);
        try {
            return await fetchFirestoreDocRest({
                projectId: restConfig.projectId,
                path: docPath,
                idToken,
                fetchImpl: restConfig.fetchImpl || fetch,
                timeoutMs: readTimeoutMs
            });
        } catch (restErr) {
            if (!forceTokenRefresh && (restErr?.status === 401 || restErr?.code === 'unauthenticated')) {
                idToken = await getRestToken(true);
                return await fetchFirestoreDocRest({
                    projectId: restConfig.projectId,
                    path: docPath,
                    idToken,
                    fetchImpl: restConfig.fetchImpl || fetch,
                    timeoutMs: readTimeoutMs
                });
            }
            throw restErr;
        }
    };

    const smartWriteDoc = async (segments, cleanData, { sdkPayload = null, replaceTopLevelFields = false, merge = true, timeoutLabel = 'write-timeout' } = {}) => {
        const docPath = segments.join('/');
        const { db, doc, setDoc, updateDoc } = deps;
        let forceTokenRefresh = false;
        const canSdkWrite = Boolean(db && doc && setDoc && !shouldUseRestDirectly());
        if (canSdkWrite) {
            try {
                const ref = doc(db, ...segments);
                if (replaceTopLevelFields && typeof updateDoc === 'function') {
                    try {
                        await withTimeout(updateDoc(ref, sdkPayload || cleanData), writeTimeoutMs, timeoutLabel);
                        return;
                    } catch (updErr) {
                        const code = String(updErr?.code || '').toLowerCase();
                        if (!code.includes('not-found')) {
                            throw updErr;
                        }
                    }
                }
                await withTimeout(setDoc(ref, sdkPayload || cleanData, { merge }), writeTimeoutMs, timeoutLabel);
                return;
            } catch (sdkErr) {
                if (isFirestoreAssertionMsg(sdkErr)) {
                    restConfig?.onSdkBroken?.(sdkErr);
                }
                const cls = classifySyncError(sdkErr);
                if (!canUseRest()) throw sdkErr;
                if (cls.isAuth) forceTokenRefresh = true;
            }
        }
        let idToken = await getRestToken(forceTokenRefresh);
        try {
            await writeFirestoreDocRest({
                projectId: restConfig.projectId,
                path: docPath,
                data: cleanData,
                merge,
                idToken,
                fetchImpl: restConfig.fetchImpl || fetch,
                timeoutMs: writeTimeoutMs
            });
        } catch (restErr) {
            if (!forceTokenRefresh && (restErr?.status === 401 || restErr?.code === 'unauthenticated')) {
                idToken = await getRestToken(true);
                await writeFirestoreDocRest({
                    projectId: restConfig.projectId,
                    path: docPath,
                    data: cleanData,
                    merge,
                    idToken,
                    fetchImpl: restConfig.fetchImpl || fetch,
                    timeoutMs: writeTimeoutMs
                });
                return;
            }
            throw restErr;
        }
    };

    const smartDeleteDoc = async (segments, timeoutLabel = 'delete-timeout') => {
        const docPath = segments.join('/');
        const { db, doc, deleteDoc } = deps;
        let forceTokenRefresh = false;
        const canSdkDelete = Boolean(db && doc && deleteDoc && !shouldUseRestDirectly());
        if (canSdkDelete) {
            try {
                const ref = doc(db, ...segments);
                await withTimeout(deleteDoc(ref), writeTimeoutMs, timeoutLabel);
                return;
            } catch (sdkErr) {
                if (isFirestoreAssertionMsg(sdkErr)) {
                    restConfig?.onSdkBroken?.(sdkErr);
                }
                const cls = classifySyncError(sdkErr);
                if (!canUseRest()) throw sdkErr;
                if (cls.isAuth) forceTokenRefresh = true;
            }
        }
        let idToken = await getRestToken(forceTokenRefresh);
        try {
            await deleteFirestoreDocRest({
                projectId: restConfig.projectId,
                path: docPath,
                idToken,
                fetchImpl: restConfig.fetchImpl || fetch,
                timeoutMs: writeTimeoutMs
            });
        } catch (restErr) {
            if (!forceTokenRefresh && (restErr?.status === 401 || restErr?.code === 'unauthenticated')) {
                idToken = await getRestToken(true);
                await deleteFirestoreDocRest({
                    projectId: restConfig.projectId,
                    path: docPath,
                    idToken,
                    fetchImpl: restConfig.fetchImpl || fetch,
                    timeoutMs: writeTimeoutMs
                });
                return;
            }
            throw restErr;
        }
    };

    let runnerRef = null;
    const runner = (async () => {
        let totalFlushed = 0;
        let deferredCount = 0;
        let hadAuthError = false;
        let hadNetworkError = false;

        do {
            pendingReflushUids.delete(uid);
            const rawOps = readPendingOps(uid, storage);
            if (rawOps.length === 0) break;

            const validOpTypes = new Set([
                'upsert_subject',
                'delete_subject',
                'upsert_grade',
                'delete_grade',
                'set_report_card_grade',
                'upsert_task',
                'delete_task',
                'patch_config',
                'set_exam_scores'
            ]);
            const invalidAck = [];
            const ops = [];
            for (const op of rawOps) {
                const isSubjectOrGrade =
                    op?.opType === 'upsert_subject' ||
                    op?.opType === 'delete_subject' ||
                    op?.opType === 'upsert_grade' ||
                    op?.opType === 'delete_grade' ||
                    op?.opType === 'set_report_card_grade';
                const isTask = op?.opType === 'upsert_task' || op?.opType === 'delete_task';
                const isMalformed =
                    !op ||
                    !op.key ||
                    !validOpTypes.has(op.opType) ||
                    (isSubjectOrGrade && !op.subjectId) ||
                    (isTask && !op.taskId);
                if (isMalformed) {
                    if (op?.key) invalidAck.push({ key: op.key, opId: op.opId });
                } else {
                    ops.push(op);
                }
            }
            if (invalidAck.length > 0) {
                removePendingOpsByAck(uid, invalidAck, storage);
            }
            if (ops.length === 0) break;

            const sortedOps = [...ops].sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));

            // 1. Flush subject creations/updates first (so grade edits never hit not-found)
            for (const op of sortedOps) {
                if (op.opType !== 'upsert_subject' && op.opType !== 'delete_subject') continue;
                if (deps.getCurrentUid && deps.getCurrentUid() !== uid) break;
                const segments = ['users', uid, op.collName || 'subjects', op.subjectId];
                try {
                    if (op.opType === 'upsert_subject') {
                        await smartWriteDoc(segments, sanitizeFirestoreValue(op.data), {
                            merge: true,
                            timeoutLabel: 'subject-write-timeout'
                        });
                    } else {
                        await smartDeleteDoc(segments, 'subject-delete-timeout');
                    }
                    removePendingOpsByAck(uid, [{ key: op.key, opId: op.opId }], storage);
                    totalFlushed++;
                } catch (err) {
                    deferredCount++;
                    const cls = classifySyncError(err);
                    if (cls.isAuth) hadAuthError = true;
                    if (cls.isNetwork) hadNetworkError = true;
                    console.warn('[Schooly Sync] subject op deferred:', op.opType, err?.code || err?.message || err);
                }
            }

            // 2. Group and flush grade / report card mutations per subject cleanly against fresh server state
            const gradeGroups = new Map();
            for (const op of sortedOps) {
                if (
                    op.opType === 'upsert_grade' ||
                    op.opType === 'delete_grade' ||
                    op.opType === 'set_report_card_grade'
                ) {
                    const groupKey = `${op.collName || 'subjects'}::${op.subjectId}`;
                    if (!gradeGroups.has(groupKey)) gradeGroups.set(groupKey, []);
                    gradeGroups.get(groupKey).push(op);
                }
            }

            for (const [groupKey, groupOps] of gradeGroups.entries()) {
                if (deps.getCurrentUid && deps.getCurrentUid() !== uid) break;
                const [collName, subjectId] = groupKey.split('::');
                const segments = ['users', uid, collName, subjectId];
                try {
                    const snap = await smartReadDoc(segments, 'subject-read-timeout');
                    let serverData = {};
                    if (snap && snap.exists && snap.data) {
                        serverData = snap.data;
                    } else if (typeof deps.getLocalSubjectFallback === 'function') {
                        const localSub = deps.getLocalSubjectFallback(subjectId);
                        if (localSub) serverData = localSub;
                    }

                    const payload = {};
                    const hasGradeOp = groupOps.some((o) => o.opType === 'upsert_grade' || o.opType === 'delete_grade');
                    const hasReportCardOp = groupOps.some((o) => o.opType === 'set_report_card_grade');
                    const deletedReportCardKeys = new Set();

                    if (hasGradeOp) {
                        payload.grades = sanitizeFirestoreValue(mergeGradesWithOps(serverData.grades || [], groupOps));
                    }
                    if (hasReportCardOp) {
                        const mergedReportCard = mergeReportCardWithOps(serverData.reportCardGrades || {}, groupOps);
                        payload.reportCardGrades = sanitizeFirestoreValue(mergedReportCard);
                        for (const op of groupOps) {
                            if (op.opType === 'set_report_card_grade' && op.halfYearKey) {
                                if (mergedReportCard[op.halfYearKey] === undefined) {
                                    deletedReportCardKeys.add(op.halfYearKey);
                                } else {
                                    deletedReportCardKeys.delete(op.halfYearKey);
                                }
                            }
                        }
                    }

                    if (!snap || !snap.exists) {
                        // Ensure required baseline fields if doc didn't exist yet on server
                        if (serverData.name) payload.name = serverData.name;
                        if (typeof serverData.isLK === 'boolean') payload.isLK = serverData.isLK;
                        if (serverData.color) payload.color = serverData.color;
                        if (typeof serverData.examWeight === 'number') payload.examWeight = serverData.examWeight;
                        if (serverData.abiType) payload.abiType = serverData.abiType;
                        if (serverData.icon) payload.icon = serverData.icon;
                        if (serverData.examWeightByHalfYear) payload.examWeightByHalfYear = serverData.examWeightByHalfYear;
                    }

                    const cleanRestPayload = sanitizeFirestoreValue(payload);
                    const sdkPayload = sanitizeFirestoreValue(payload);
                    if (hasReportCardOp && deletedReportCardKeys.size > 0 && typeof deps.deleteField === 'function') {
                        if (!sdkPayload.reportCardGrades || typeof sdkPayload.reportCardGrades !== 'object') {
                            sdkPayload.reportCardGrades = {};
                        }
                        for (const deletedKey of deletedReportCardKeys) {
                            sdkPayload.reportCardGrades[deletedKey] = deps.deleteField();
                        }
                    }

                    await smartWriteDoc(segments, cleanRestPayload, {
                        sdkPayload,
                        merge: true,
                        timeoutLabel: 'grade-write-timeout'
                    });
                    removePendingOpsByAck(uid, groupOps.map((o) => ({ key: o.key, opId: o.opId })), storage);
                    totalFlushed += groupOps.length;
                } catch (err) {
                    deferredCount += groupOps.length;
                    const cls = classifySyncError(err);
                    if (cls.isAuth) hadAuthError = true;
                    if (cls.isNetwork) hadNetworkError = true;
                    console.warn('[Schooly Sync] grade/rc group deferred:', subjectId, err?.code || err?.message || err);
                }
            }

            // 3. Flush tasks
            for (const op of sortedOps) {
                if (op.opType !== 'upsert_task' && op.opType !== 'delete_task') continue;
                if (deps.getCurrentUid && deps.getCurrentUid() !== uid) break;
                const segments = ['users', uid, 'tasks', op.taskId];
                try {
                    if (op.opType === 'upsert_task') {
                        await smartWriteDoc(segments, sanitizeFirestoreValue(op.data), {
                            merge: true,
                            timeoutLabel: 'task-write-timeout'
                        });
                    } else {
                        await smartDeleteDoc(segments, 'task-delete-timeout');
                    }
                    removePendingOpsByAck(uid, [{ key: op.key, opId: op.opId }], storage);
                    totalFlushed++;
                } catch (err) {
                    deferredCount++;
                    const cls = classifySyncError(err);
                    if (cls.isAuth) hadAuthError = true;
                    if (cls.isNetwork) hadNetworkError = true;
                    console.warn('[Schooly Sync] task op deferred:', op.taskId, err?.code || err?.message || err);
                }
            }

            // 4. Flush config patches (replaceTopLevelFields so deleted timetableSlotMeta / timetable entries vanish cleanly on server)
            const configOps = sortedOps.filter((op) => op.opType === 'patch_config');
            if (configOps.length > 0 && (!deps.getCurrentUid || deps.getCurrentUid() === uid)) {
                try {
                    const mergedPatch = {};
                    let replaceSlotMeta = false;
                    for (const op of configOps) {
                        const patch = sanitizeFirestoreValue(op.data);
                        if (op.key === 'cfg:timetable' && Object.prototype.hasOwnProperty.call(patch, 'timetableSlotMeta')) {
                            replaceSlotMeta = true;
                        }
                        if (patch.timetable && mergedPatch.timetable) {
                            mergedPatch.timetable = { ...mergedPatch.timetable, ...patch.timetable };
                            delete patch.timetable;
                        }
                        if (patch.timetableWeekB && mergedPatch.timetableWeekB) {
                            mergedPatch.timetableWeekB = { ...mergedPatch.timetableWeekB, ...patch.timetableWeekB };
                            delete patch.timetableWeekB;
                        }
                        if (!replaceSlotMeta && patch.timetableSlotMeta && mergedPatch.timetableSlotMeta) {
                            mergedPatch.timetableSlotMeta = { ...mergedPatch.timetableSlotMeta, ...patch.timetableSlotMeta };
                            delete patch.timetableSlotMeta;
                        }
                        Object.assign(mergedPatch, patch);
                    }
                    await smartWriteDoc(['users', uid, 'settings', 'config'], sanitizeFirestoreValue(mergedPatch), {
                        merge: true,
                        replaceTopLevelFields: replaceSlotMeta || Boolean(mergedPatch.timetable || mergedPatch.timetableWeekB),
                        timeoutLabel: 'config-write-timeout'
                    });
                    removePendingOpsByAck(uid, configOps.map((o) => ({ key: o.key, opId: o.opId })), storage);
                    totalFlushed += configOps.length;
                } catch (err) {
                    deferredCount += configOps.length;
                    const cls = classifySyncError(err);
                    if (cls.isAuth) hadAuthError = true;
                    if (cls.isNetwork) hadNetworkError = true;
                    console.warn('[Schooly Sync] config patch deferred:', err?.code || err?.message || err);
                }
            }

            // 5. Flush exam scores
            const examOps = sortedOps.filter((op) => op.opType === 'set_exam_scores');
            if (examOps.length > 0 && (!deps.getCurrentUid || deps.getCurrentUid() === uid)) {
                try {
                    const latestExamOp = examOps[examOps.length - 1];
                    await smartWriteDoc(['users', uid, 'abitur', 'scores'], sanitizeFirestoreValue(latestExamOp.data), {
                        merge: true,
                        timeoutLabel: 'exam-write-timeout'
                    });
                    removePendingOpsByAck(uid, examOps.map((o) => ({ key: o.key, opId: o.opId })), storage);
                    totalFlushed += examOps.length;
                } catch (err) {
                    deferredCount += examOps.length;
                    const cls = classifySyncError(err);
                    if (cls.isAuth) hadAuthError = true;
                    if (cls.isNetwork) hadNetworkError = true;
                    console.warn('[Schooly Sync] exam scores deferred:', err?.code || err?.message || err);
                }
            }
        } while (pendingReflushUids.has(uid));

        return {
            flushed: totalFlushed,
            remaining: readPendingOps(uid, storage).length,
            deferred: deferredCount,
            hadAuthError,
            hadNetworkError
        };
    })();

    runnerRef = { promise: runner, startedAt: Date.now() };
    activeFlushPromises.set(uid, runnerRef);
    try {
        return await runner;
    } finally {
        if (activeFlushPromises.get(uid) === runnerRef) {
            activeFlushPromises.delete(uid);
        }
    }
}

export function filterIncomingFriendRequests(notifications = []) {
    if (!Array.isArray(notifications)) return [];
    return notifications
        .filter((n) => n && n.type === 'friend_request' && !n.responded)
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
}

export function countNotificationBadges(notifications = []) {
    if (!Array.isArray(notifications)) return 0;
    const ids = new Set();
    for (const n of notifications) {
        if (!n || !n.id) continue;
        if (!n.read || (n.type === 'friend_request' && !n.responded)) {
            ids.add(n.id);
        }
    }
    return ids.size;
}

export function detectNewFriendNotifications(nextList = [], seenIds = new Set(), isInitialLoad = false) {
    if (!Array.isArray(nextList) || isInitialLoad) return [];
    const out = [];
    for (const n of nextList) {
        if (!n || !n.id || seenIds.has(n.id)) continue;
        if (n.type === 'friend_request' && !n.responded) {
            out.push(n);
        } else if (n.type === 'friend_accepted' && !n.read) {
            out.push(n);
        } else if (n.type === 'apk_update' && !n.read) {
            out.push(n);
        }
    }
    return out;
}

