import { subscribe } from 'node:diagnostics_channel';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { classifyOutcome, outcomeFromResponse } from '../../../src/server/platform/failure.js';

const proof = new URL('./output.jsonl', import.meta.url);
const retryImages = process.argv[2] === 'retry-images';
if (!retryImages && existsSync(proof)) throw new Error('Use a fresh proof path before repeating the probe');

const sites = {
  Y: {
    port: 8377, live: '1269488', missing: '12694888888',
    page: id => 'https://yande.re/post/show/' + id,
    api: id => 'https://yande.re/post.json?tags=id%3A' + id + '&limit=1',
  },
  D: {
    port: 7907, live: '12170601', missing: '121706011',
    page: id => 'https://danbooru.donmai.us/posts/' + id,
    api: id => 'https://danbooru.donmai.us/posts/' + id + '.json',
  },
  P: {
    port: 7912, alternate: 7916, live: '1107960', missing: '110796015',
    page: id => 'https://www.pixiv.net/artworks/' + id,
    api: id => 'https://www.pixiv.net/ajax/illust/' + id,
  },
};
const knownHeaderNames = new Set(['content-type', 'content-length', 'retry-after', 'server', 'location', 'cf-mitigated']);
let events = [];
let notBefore = 0;
let attempts = 0;

function headersOf(raw) {
  const pairs = [];
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i += 2) pairs.push([raw[i], raw[i + 1]]);
  } else {
    pairs.push(...Object.entries(raw ?? {}));
  }
  return Object.fromEntries(pairs.map(([name, value]) => [String(name).toLowerCase(), String(value)])
    .filter(([name]) => knownHeaderNames.has(name)));
}

const info = request => ({ method: request.method, origin: request.origin, path: request.path });
subscribe('undici:request:create', ({ request }) => events.push({ event: 'request', ...info(request) }));
subscribe('undici:request:headers', ({ request, response }) => events.push({
  event: 'headers', ...info(request), status: response.statusCode, headers: headersOf(response.headers),
}));
subscribe('undici:request:error', ({ request, error }) => events.push({
  event: 'error', ...info(request), name: error?.name, code: error?.code, message: error?.message,
}));

function inspectBody(bytes, media) {
  if (media.startsWith('image/')) return { byteCount: bytes.length, prefix16Hex: bytes.subarray(0, 16).toString('hex') };
  const text = bytes.toString('utf8');
  const prefix = { byteCount: bytes.length, prefix200: bytes.subarray(0, 200).toString('utf8') };
  if (media.includes('json')) {
    let body;
    try { body = JSON.parse(text); } catch { return prefix; }
    const item = Array.isArray(body) ? body[0] : body.body ?? body;
    return {
      ...prefix, count: Array.isArray(body) ? body.length : null, foundId: item?.id ?? item?.illustId ?? null,
      original: item?.urls?.original ?? item?.file_url ?? null, error: body.error ?? null,
      message: body.message ?? null, isDeleted: item?.is_deleted ?? null, status: item?.status ?? null,
    };
  }
  if (media.includes('html')) {
    const title = text.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim().replace(/\s+/g, ' ').slice(0, 140);
    const markers = [...new Set(text.match(/page not found|post not found|this work (?:does not exist|has been deleted)|just a moment|cloudflare challenge|ページが見つかりません|作品が見つかりません|找不到该作品|该作品不存在/gi) ?? [])].slice(0, 12);
    const snippet = markers.length ? text.slice(Math.max(0, text.indexOf(markers[0]) - 45), text.indexOf(markers[0]) + markers[0].length + 45) : null;
    return { ...prefix, title: title ?? null, markers, snippet };
  }
  return prefix;
}

async function get(site, sample, kind, url, port, ref = null, round = 1, timeoutMs = 12000) {
  if (++attempts > 36) throw new Error('Request allowance exhausted');
  await delay(Math.max(0, notBefore - Date.now()));
  events = [];
  const started = new Date().toISOString();
  const headers = { 'Accept-Encoding': 'identity', ...(ref ? { Referer: ref } : {}) };
  const result = await httpGet(url, { egress: { kind: 'port', port }, headers, binary: true, timeoutMs });
  const finished = new Date().toISOString();
  notBefore = Date.now() + 1100;
  const outcome = outcomeFromResponse(result);
  let classification;
  try { classification = classifyOutcome(outcome); } catch (error) { classification = { thrown: error.message }; }
  const body = inspectBody(Buffer.from(result.body), result.headers.contentType);
  const row = {
    site, sample, kind, round, url, port, ref, started, finished, timeoutMs,
    code: {
      status: result.status, ok: result.ok, errorKind: result.errorKind, outcome, classification,
      finalUrl: result.finalUrl, redirectedOffDomain: result.redirectedOffDomain, headers: result.headers,
    },
    body, events,
  };
  const line = JSON.stringify(row);
  appendFileSync(proof, line + '\n', 'utf8');
  console.log(line);
  return row;
}

async function sample(site, label, kind, url, port, alternate, ref) {
  const row = await get(site, label, kind, url, port, ref);
  if (row.code.status || !row.code.errorKind) return row;
  return get(site, label, kind, url, alternate ?? port, ref, 2);
}

if (retryImages) {
  const history = readFileSync(proof, 'utf8').trim().split('\n').map(JSON.parse);
  attempts = history.length;
  notBefore = Date.parse(history.at(-1).finished) + 1100;
  for (const row of history.filter(item => item.kind === 'image' && item.round === 1 && item.code.status === 200 && item.code.errorKind)) {
    if (history.some(attempt => attempt.site === row.site && attempt.kind === 'image' && attempt.round === 2)) continue;
    await get(row.site, row.sample, row.kind, row.url, row.port, row.ref, 2, 45000);
  }
} else {
  for (const [site, specification] of Object.entries(sites)) {
    const { port, alternate, live, missing, api, page } = specification;
    const liveApi = await sample(site, 'live', 'api', api(live), port, alternate);
    await sample(site, 'missing', 'api', api(missing), liveApi.port, alternate === liveApi.port ? port : alternate);
    await sample(site, 'live', 'page', page(live), liveApi.port, alternate === liveApi.port ? port : alternate);
    await sample(site, 'missing', 'page', page(missing), liveApi.port, alternate === liveApi.port ? port : alternate);
    const file = liveApi.body.original;
    if (liveApi.code.status === 200 && String(liveApi.body.foundId) === live && file && /^https:\/\//.test(file)) {
      await sample(site, 'live', 'image', file, liveApi.port, alternate === liveApi.port ? port : alternate,
        site === 'P' ? 'https://www.pixiv.net/' : null);
    }
    await get(site, 'live', 'api-refused', api(live), 49163);
  }
}
