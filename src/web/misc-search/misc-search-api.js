import { planArtistImport } from '../../server/misc-search/import-artist.js';

async function readOk(res) {
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* Non-JSON error responses are handled by the status code. */
  }
  if (!res.ok) throw new Error(payload && payload.error ? payload.error : `HTTP ${res.status}`);
  return payload;
}

export function createBatch(root) {
  return fetch('/api/misc-search/batches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ root }),
  }).then(readOk);
}

export function listBatches() {
  return fetch('/api/misc-search/batches').then(readOk);
}

export function advanceBatch(batchId, limit) {
  return fetch(`/api/misc-search/batches/${encodeURIComponent(String(batchId))}/advance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ limit }),
  }).then(readOk);
}

export function readBatch(batchId, { restore = false, scope = null } = {}) {
  const params = [];
  if (restore) {
    params.push('restore=1');
    if (scope !== null) params.push(`scope=${encodeURIComponent(scope.join(','))}`);
  }
  const suffix = params.length === 0 ? '' : `?${params.join('&')}`;
  return fetch(`/api/misc-search/batches/${encodeURIComponent(String(batchId))}${suffix}`).then(readOk);
}

export function thumbUrlOf(batchId, imageId) {
  return `/api/misc-search/batches/${encodeURIComponent(String(batchId))}/images/${encodeURIComponent(String(imageId))}/thumb`;
}

export function closeBatch(batchId) {
  return fetch(`/api/misc-search/batches/${encodeURIComponent(String(batchId))}/close`, { method: 'POST' }).then(readOk);
}

export function importArtist(input) {
  const plan = planArtistImport({ view: input?.view });
  const endpoint = plan?.endpoint ?? '/api/identify';
  const body = plan?.body ?? { input: String(input?.artistId ?? input) };
  if (plan?.autoBind) body.autoBind = true;
  return fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(readOk);
}
