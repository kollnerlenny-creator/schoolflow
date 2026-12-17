export const GOOGLE_DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';
const DEFAULT_DRIVE_TIMEOUT_MS = 22000;

export function dataUrlToUint8Array(dataUrl) {
    if (typeof dataUrl !== 'string' || !dataUrl.includes(',')) {
        return { bytes: new Uint8Array(0), mimeType: 'image/jpeg' };
    }
    const [header, b64] = dataUrl.split(',');
    const mimeMatch = header.match(/data:([^;]+);base64/i);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    if (typeof atob === 'function') {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
            bytes[i] = bin.charCodeAt(i);
        }
        return { bytes, mimeType };
    }
    const buf = Buffer.from(b64, 'base64');
    return { bytes: new Uint8Array(buf), mimeType };
}

export function uint8ArrayToDataUrl(bytes, mimeType = 'image/jpeg') {
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
    if (typeof btoa === 'function') {
        let binary = '';
        const chunkSize = 0x8000;
        for (let i = 0; i < arr.length; i += chunkSize) {
            const slice = arr.subarray(i, i + chunkSize);
            binary += String.fromCharCode.apply(null, slice);
        }
        return `data:${mimeType};base64,${btoa(binary)}`;
    }
    return `data:${mimeType};base64,${Buffer.from(arr).toString('base64')}`;
}

export function isTransientDriveError(err) {
    if (!err) return false;
    const status = Number(err.status) || 0;
    if (status === 401 || status === 403 || status === 404) return false;
    if (status === 408 || status === 429 || (status >= 500 && status <= 599)) return true;
    const name = String(err.name || '');
    if (name === 'AbortError' || name === 'TimeoutError') return true;
    const msg = String(err.message || '').toLowerCase();
    return msg.includes('network') || msg.includes('fetch') || msg.includes('timeout') || msg.includes('aborted');
}

async function fetchWithDriveTimeout(fetchImpl, url, opts = {}, timeoutMs = DEFAULT_DRIVE_TIMEOUT_MS) {
    if (typeof AbortController === 'undefined' || !Number.isFinite(timeoutMs) || timeoutMs <= 0) {
        return fetchImpl(url, opts);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
        try { controller.abort(); } catch (_) {}
    }, timeoutMs);
    try {
        return await fetchImpl(url, { ...opts, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

export async function withDriveRetry(fn, { maxAttempts = 3, baseDelayMs = 650, sleepFn = null } = {}) {
    const wait = sleepFn || ((ms) => new Promise((r) => setTimeout(r, ms)));
    let lastErr = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await fn(attempt);
        } catch (err) {
            lastErr = err;
            if (!isTransientDriveError(err) || attempt >= maxAttempts) {
                throw err;
            }
            const jitter = Math.round(Math.random() * 180);
            const delay = Math.max(0, baseDelayMs * Math.pow(2, attempt - 1) + jitter);
            if (delay > 0) await wait(delay);
        }
    }
    throw lastErr;
}

export async function findScanFileInDriveAppData(accessToken, { assetId = '', driveFileId = '', timeoutMs = 15000 } = {}, fetchImpl = fetch) {
    if (!accessToken) return null;
    if (driveFileId) {
        const res = await fetchWithDriveTimeout(
            fetchImpl,
            `${DRIVE_FILES_API}/${encodeURIComponent(driveFileId)}?fields=id,name,appProperties,trashed`,
            { headers: { Authorization: `Bearer ${accessToken}` } },
            timeoutMs
        );
        if (res.ok) {
            const file = await res.json();
            if (file && file.id && !file.trashed) return file;
        }
    }
    if (!assetId) return null;
    const safeAssetId = String(assetId).replace(/'/g, "\\'");
    const q = encodeURIComponent(`appProperties has { key='schoolyAssetId' and value='${safeAssetId}' } and trashed = false`);
    const listRes = await fetchWithDriveTimeout(
        fetchImpl,
        `${DRIVE_FILES_API}?spaces=appDataFolder&q=${q}&fields=files(id,name,appProperties,modifiedTime)`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
        timeoutMs
    );
    if (!listRes.ok) {
        const errText = await listRes.text().catch(() => '');
        const err = new Error(`Google Drive Suche fehlgeschlagen (${listRes.status}): ${errText}`);
        err.status = listRes.status;
        throw err;
    }
    const data = await listRes.json();
    const first = Array.isArray(data?.files) && data.files.length > 0 ? data.files[0] : null;
    return first || null;
}

export async function uploadScanToDriveAppData(accessToken, {
    assetId,
    blob = null,
    dataUrl = '',
    fileName = '',
    mimeType = 'image/jpeg',
    kind = '',
    retryOptions = {},
} = {}, fetchImpl = fetch) {
    if (!accessToken || !assetId || (!blob && !dataUrl)) {
        throw new Error('Fehlende Parameter für Google Drive Upload');
    }

    const isPdfAsset = kind === 'pdf' || String(assetId).startsWith('pdfp_');
    const isPdfSource = kind === 'pdf-source' || String(assetId).startsWith('pdfsrc_');
    const resolvedKind = isPdfSource ? 'hefter-pdf-source' : (isPdfAsset ? 'hefter-pdf-page' : 'hefter-scan');

    const existing = await findScanFileInDriveAppData(accessToken, { assetId }, fetchImpl).catch((err) => {
        if (err?.status === 401) throw err;
        return null;
    });
    if (existing?.id) {
        return { driveFileId: existing.id, reused: true };
    }

    let rawBytes;
    let contentType = mimeType || 'image/jpeg';
    if (blob && typeof blob.arrayBuffer === 'function') {
        const ab = await blob.arrayBuffer();
        rawBytes = new Uint8Array(ab);
        if (blob.type) contentType = blob.type;
    } else {
        const parsed = dataUrlToUint8Array(dataUrl);
        rawBytes = parsed.bytes;
        if (parsed.mimeType) contentType = parsed.mimeType;
    }

    const ext = contentType === 'application/pdf' ? 'pdf' : (contentType === 'image/png' ? 'png' : 'jpg');
    const cleanName = fileName || (isPdfSource ? `schooly_src_${assetId}.pdf` : (isPdfAsset ? `schooly_pdf_${assetId}.${ext}` : `schooly_scan_${assetId}.${ext}`));

    const metadata = {
        name: cleanName,
        parents: ['appDataFolder'],
        mimeType: contentType,
        appProperties: {
            schoolyAssetId: String(assetId),
            kind: resolvedKind,
        },
    };

    const boundary = `schooly_drive_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const encoder = new TextEncoder();
    const metaPart = encoder.encode(
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`
    );
    const endPart = encoder.encode(`\r\n--${boundary}--`);
    const bodyBytes = new Uint8Array(metaPart.length + rawBytes.length + endPart.length);
    bodyBytes.set(metaPart, 0);
    bodyBytes.set(rawBytes, metaPart.length);
    bodyBytes.set(endPart, metaPart.length + rawBytes.length);

    return await withDriveRetry(async () => {
        const res = await fetchWithDriveTimeout(
            fetchImpl,
            `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,name`,
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': `multipart/related; boundary=${boundary}`,
                },
                body: bodyBytes,
            },
            DEFAULT_DRIVE_TIMEOUT_MS
        );

        if (!res.ok) {
            const errText = await res.text().catch(() => '');
            const err = new Error(`Google Drive Upload fehlgeschlagen (${res.status}): ${errText}`);
            err.status = res.status;
            throw err;
        }

        const uploaded = await res.json();
        return { driveFileId: uploaded.id, reused: false };
    }, retryOptions);
}

export async function downloadScanFromDriveAppData(accessToken, {
    driveFileId = '',
    assetId = '',
    asBlobOnly = false,
    retryOptions = {},
} = {}, fetchImpl = fetch) {
    if (!accessToken) {
        throw new Error('Kein Google Drive Token vorhanden');
    }
    let resolvedFileId = driveFileId;
    if (!resolvedFileId && assetId) {
        const found = await withDriveRetry(
            () => findScanFileInDriveAppData(accessToken, { assetId }, fetchImpl),
            retryOptions
        );
        resolvedFileId = found?.id || '';
    }
    if (!resolvedFileId) return null;

    return await withDriveRetry(async () => {
        const res = await fetchWithDriveTimeout(
            fetchImpl,
            `${DRIVE_FILES_API}/${encodeURIComponent(resolvedFileId)}?alt=media`,
            { headers: { Authorization: `Bearer ${accessToken}` } },
            DEFAULT_DRIVE_TIMEOUT_MS
        );
        if (!res.ok) {
            const err = new Error(`Google Drive Download fehlgeschlagen (${res.status})`);
            err.status = res.status;
            throw err;
        }
        const contentType = res.headers?.get?.('content-type') || 'image/jpeg';
        const buf = await res.arrayBuffer();
        const bytes = new Uint8Array(buf);
        const blob = typeof Blob !== 'undefined' ? new Blob([bytes], { type: contentType }) : null;
        const dataUrl = asBlobOnly ? '' : uint8ArrayToDataUrl(bytes, contentType);
        return {
            driveFileId: resolvedFileId,
            blob,
            dataUrl,
            mimeType: contentType,
        };
    }, retryOptions);
}

export async function deleteScanFromDriveAppData(accessToken, {
    driveFileId = '',
    assetId = '',
    retryOptions = {},
} = {}, fetchImpl = fetch) {
    if (!accessToken) return false;
    let resolvedFileId = driveFileId;
    if (!resolvedFileId && assetId) {
        const found = await findScanFileInDriveAppData(accessToken, { assetId }, fetchImpl).catch((err) => {
            if (err?.status === 401) throw err;
            return null;
        });
        resolvedFileId = found?.id || '';
    }
    if (!resolvedFileId) return false;

    return await withDriveRetry(async () => {
        const res = await fetchWithDriveTimeout(
            fetchImpl,
            `${DRIVE_FILES_API}/${encodeURIComponent(resolvedFileId)}`,
            {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${accessToken}` },
            },
            15000
        );
        if (!res.ok && res.status !== 404) {
            const err = new Error(`Google Drive Löschen fehlgeschlagen (${res.status})`);
            err.status = res.status;
            throw err;
        }
        return true;
    }, retryOptions);
}

export async function processDriveSyncQueue(ops = [], {
    accessToken,
    getLocalAsset = async () => null,
    onUploaded = async () => {},
    onCompleted = () => {},
    onAuthExpired = () => {},
    fetchImpl = fetch,
    retryOptions = {},
} = {}) {
    if (!accessToken || !Array.isArray(ops) || ops.length === 0) {
        return { processed: 0, succeeded: 0, failed: 0, authExpired: false, errors: [] };
    }

    let succeeded = 0;
    let failed = 0;
    let authExpired = false;
    const errors = [];

    for (const opItem of ops) {
        if (!opItem?.assetId || !opItem?.op) continue;
        try {
            if (opItem.op === 'upload') {
                const asset = await getLocalAsset(opItem.assetId);
                if (!asset?.blob && !asset?.dataUrl) {
                    onCompleted(opItem);
                    succeeded++;
                    continue;
                }
                const res = await uploadScanToDriveAppData(accessToken, {
                    assetId: opItem.assetId,
                    blob: asset.blob || null,
                    dataUrl: asset.dataUrl || '',
                    kind: opItem.kind || '',
                    retryOptions,
                }, fetchImpl);
                if (res?.driveFileId) {
                    await onUploaded(opItem, res.driveFileId);
                }
                onCompleted(opItem);
                succeeded++;
            } else if (opItem.op === 'delete') {
                await deleteScanFromDriveAppData(accessToken, {
                    driveFileId: opItem.driveFileId || '',
                    assetId: opItem.assetId,
                    retryOptions,
                }, fetchImpl);
                onCompleted(opItem);
                succeeded++;
            }
        } catch (err) {
            if (err?.status === 401) {
                authExpired = true;
                onAuthExpired(err);
                break;
            }
            failed++;
            errors.push({
                assetId: opItem.assetId,
                status: Number(err?.status) || 0,
                message: String(err?.message || 'Drive-Fehler'),
            });
        }
    }

    return { processed: succeeded + failed, succeeded, failed, authExpired, errors };
}
