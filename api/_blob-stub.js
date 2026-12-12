// MOCKED — in-memory Map stub replacing @vercel/blob for AI Studio runtime (data lost on container sleep)
const blobStore = new Map();

export async function put(pathname, body, options = {}) {
  const key = String(pathname || '').replace(/^\/+/, '');
  const buffer = Buffer.isBuffer(body)
    ? body
    : Buffer.from(typeof body === 'string' ? body : await new Response(body).arrayBuffer());
  const contentType = options.contentType || 'application/octet-stream';
  blobStore.set(key, {
    buffer,
    contentType,
    access: options.access || 'public',
  });
  return {
    pathname: key,
    url: `https://mock-blob.local/${encodeURIComponent(key)}`,
    contentType,
  };
}

export async function get(pathname) {
  const key = String(pathname || '').replace(/^\/+/, '');
  const entry = blobStore.get(key);
  if (!entry) {
    return { statusCode: 404, stream: null };
  }
  return {
    statusCode: 200,
    stream: entry.buffer,
    blob: { pathname: key, contentType: entry.contentType },
  };
}

export async function del(urlsOrPaths) {
  const list = Array.isArray(urlsOrPaths) ? urlsOrPaths : [urlsOrPaths];
  for (const item of list) {
    const str = String(item || '');
    if (blobStore.has(str)) {
      blobStore.delete(str);
      continue;
    }
    const prefix = 'https://mock-blob.local/';
    if (str.startsWith(prefix)) {
      const decoded = decodeURIComponent(str.slice(prefix.length));
      blobStore.delete(decoded);
    }
  }
}
