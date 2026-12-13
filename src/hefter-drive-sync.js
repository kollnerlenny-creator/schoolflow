export const GOOGLE_DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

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

export async function findScanFileInDriveAppData(accessToken, { assetId = '', driveFileId = '' } = {}, fetchImpl = fetch) {
    if (!accessToken) return null;
    if (driveFileId) {
        const res = await fetchImpl(
            `${DRIVE_FILES_API}/${encodeURIComponent(driveFileId)}?fields=id,name,appProperties,trashed`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (res.ok) {
            const file = await res.json();
            if (file && file.id && !file.trashed) return file;
        }
    }
    if (!assetId) return null;
    const safeAssetId = String(assetId).replace(/'/g, "\\'");
    const q = encodeURIComponent(`appProperties has { key='schoolyAssetId' and value='${safeAssetId}' } and trashed = false`);
    const listRes = await fetchImpl(
        `${DRIVE_FILES_API}?spaces=appDataFolder&q=${q}&fields=files(id,name,appProperties,modifiedTime)`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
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
    dataUrl,
    fileName = '',
    mimeType = 'image/jpeg',
} = {}, fetchImpl = fetch) {
    if (!accessToken || !assetId || !dataUrl) {
        throw new Error('Fehlende Parameter für Google Drive Upload');
    }

    const existing = await findScanFileInDriveAppData(accessToken, { assetId }, fetchImpl).catch(() => null);
    if (existing?.id) {
        return { driveFileId: existing.id, reused: true };
    }

    const parsed = dataUrlToUint8Array(dataUrl);
    const contentType = parsed.mimeType || mimeType || 'image/jpeg';
    const cleanName = fileName || `schooly_scan_${assetId}.jpg`;

    const metadata = {
        name: cleanName,
        parents: ['appDataFolder'],
        mimeType: contentType,
        appProperties: {
            schoolyAssetId: String(assetId),
            kind: 'hefter-scan',
        },
    };

    const boundary = `schooly_drive_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const encoder = new TextEncoder();
    const metaPart = encoder.encode(
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`
    );
    const endPart = encoder.encode(`\r\n--${boundary}--`);
    const bodyBytes = new Uint8Array(metaPart.length + parsed.bytes.length + endPart.length);
    bodyBytes.set(metaPart, 0);
    bodyBytes.set(parsed.bytes, metaPart.length);
    bodyBytes.set(endPart, metaPart.length + parsed.bytes.length);

    const res = await fetchImpl(`${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,name`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: bodyBytes,
    });

    if (!res.ok) {
        const errText = await res.text().catch(() => '');
        const err = new Error(`Google Drive Upload fehlgeschlagen (${res.status}): ${errText}`);
        err.status = res.status;
        throw err;
    }

    const uploaded = await res.json();
    return { driveFileId: uploaded.id, reused: false };
}

export async function downloadScanFromDriveAppData(accessToken, {
    driveFileId = '',
    assetId = '',
} = {}, fetchImpl = fetch) {
    if (!accessToken) {
        throw new Error('Kein Google Drive Token vorhanden');
    }
    let resolvedFileId = driveFileId;
    if (!resolvedFileId && assetId) {
        const found = await findScanFileInDriveAppData(accessToken, { assetId }, fetchImpl);
        resolvedFileId = found?.id || '';
    }
    if (!resolvedFileId) return null;

    const res = await fetchImpl(
        `${DRIVE_FILES_API}/${encodeURIComponent(resolvedFileId)}?alt=media`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!res.ok) {
        const err = new Error(`Google Drive Download fehlgeschlagen (${res.status})`);
        err.status = res.status;
        throw err;
    }
    const contentType = res.headers?.get?.('content-type') || 'image/jpeg';
    const buf = await res.arrayBuffer();
    const dataUrl = uint8ArrayToDataUrl(new Uint8Array(buf), contentType);
    return {
        driveFileId: resolvedFileId,
        dataUrl,
        mimeType: contentType,
    };
}

export async function deleteScanFromDriveAppData(accessToken, {
    driveFileId = '',
    assetId = '',
} = {}, fetchImpl = fetch) {
    if (!accessToken) return false;
    let resolvedFileId = driveFileId;
    if (!resolvedFileId && assetId) {
        const found = await findScanFileInDriveAppData(accessToken, { assetId }, fetchImpl).catch(() => null);
        resolvedFileId = found?.id || '';
    }
    if (!resolvedFileId) return false;

    const res = await fetchImpl(
        `${DRIVE_FILES_API}/${encodeURIComponent(resolvedFileId)}`,
        {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${accessToken}` },
        }
    );
    if (!res.ok && res.status !== 404) {
        const err = new Error(`Google Drive Löschen fehlgeschlagen (${res.status})`);
        err.status = res.status;
        throw err;
    }
    return true;
}
