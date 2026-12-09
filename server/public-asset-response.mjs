import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const brotli = promisify(brotliCompress);
const zip = promisify(gzip);
const compressible = new Set(['.html', '.css', '.mjs', '.js', '.svg', '.webmanifest', '.json', '.md', '.txt']);
const revalidatable = new Set(['.css', '.mjs', '.js', '.svg', '.png', '.jpg', '.webp', '.woff2', '.glb']);
const cacheLimit = 8 * 1024 * 1024;

function negotiate(header, canCompress) {
  const weights = new Map();
  for (const offer of (header ?? '').toLowerCase().split(',')) {
    const [coding, ...parameters] = offer.trim().split(';');
    const qualityField = parameters.map(value => value.trim()).find(value => value.startsWith('q='));
    const weight = qualityField?.slice(2) ?? '1';
    const quality = /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(weight) ? Number(weight) : 0;
    weights.set(coding.trim(), quality);
  }
  const fallback = weights.get('*') ?? 0;
  const identity = weights.get('identity');
  const identityAllowed = (identity ?? (weights.get('*') === 0 ? 0 : 1)) > 0;
  const br = canCompress ? weights.get('br') ?? fallback : 0;
  const gz = canCompress ? weights.get('gzip') ?? fallback : 0;
  const best = Math.max(br, gz);
  const encoding = best && best >= (identity ?? 0) ? (br >= gz ? 'br' : 'gzip') : null;
  return { encoding, identityAllowed };
}

async function loadAsset(file, encoding, identityAllowed, validate) {
  const original = await readFile(file);
  let body = original;
  if (encoding && (original.length >= 1024 || !identityAllowed)) {
    const compressed = encoding === 'br'
      ? await brotli(original, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } })
      : await zip(original);
    if (compressed.length < original.length || !identityAllowed) body = compressed;
  }
  return {
    body,
    encoding: body === original ? null : encoding,
    // The weak validator identifies the same decoded bytes in each encoding.
    etag: validate ? `W/"${createHash('sha256').update(original).digest('hex')}"` : null,
  };
}

function matches(header, etag) {
  return header?.split(',').some(item => {
    const value = item.trim();
    return value === '*' || value.replace(/^W\//, '') === etag.slice(2);
  });
}

export function createPublicAssetResponse(root, { immutableFiles = false } = {}) {
  const cache = new Map(), loading = new Map();
  let cachedBytes = 0;

  function getAsset(filename, encoding, identityAllowed, validate) {
    const file = join(root, filename);
    if (!immutableFiles) return loadAsset(file, encoding, identityAllowed, validate);
    const key = JSON.stringify([filename, encoding, identityAllowed]);
    const hit = cache.get(key);
    if (hit) {
      cache.delete(key);
      cache.set(key, hit);
      return hit;
    }
    if (!loading.has(key)) {
      const flight = loadAsset(file, encoding, identityAllowed, validate).then(asset => {
        if (asset.body.length <= cacheLimit / 8) {
          while (cache.size >= 1024 || cachedBytes + asset.body.length > cacheLimit) {
            const oldest = cache.keys().next().value;
            cachedBytes -= cache.get(oldest).body.length;
            cache.delete(oldest);
          }
          cache.set(key, asset);
          cachedBytes += asset.body.length;
        }
        return asset;
      }).finally(() => loading.delete(key));
      loading.set(key, flight);
    }
    return loading.get(key);
  }

  // Call only after the public allow-list and method have been checked.
  return async function sendAsset(req, res, filename, headers) {
    const extension = extname(filename);
    const validate = revalidatable.has(extension) && filename !== 'sw.js' && !filename.endsWith('/offline-worker.js');
    const { encoding, identityAllowed } = negotiate(req.headers['accept-encoding'], compressible.has(extension));
    headers.Vary = 'Accept-Encoding';
    if (!encoding && !identityAllowed) {
      res.writeHead(406, { ...headers, 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    const asset = await getAsset(filename, encoding, identityAllowed, validate);
    if (res.destroyed || res.writableEnded) return;
    if (asset.etag) {
      if (headers['Cache-Control'] === 'no-store') headers['Cache-Control'] = 'private, no-cache';
      headers.ETag = asset.etag;
    }
    if (asset.etag && matches(req.headers['if-none-match'], asset.etag)) {
      res.writeHead(304, headers);
      res.end();
      return;
    }
    if (asset.encoding) headers['Content-Encoding'] = asset.encoding;
    res.writeHead(200, { ...headers, 'Content-Length': asset.body.length });
    res.end(req.method === 'HEAD' ? undefined : asset.body);
  };
}
