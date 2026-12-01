import { subscribe } from 'node:diagnostics_channel';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { ProxyAgent, setGlobalDispatcher } from 'undici';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { classifyOutcome, outcomeFromResponse } from '../../../src/server/platform/failure.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';

const output = new URL('./output.jsonl', import.meta.url);
const mode = process.argv[2] ?? 'initial';
if (mode === 'initial' && existsSync(output)) throw new Error('This run already has output. Use a fresh evidence directory to repeat.');

const p = 'https://www.pixiv.net';
const y = 'https://yande.re';
const d = 'https://danbooru.donmai.us';
const nonexistentName = 'zz_seq946_artist_absent_91b10f7ad2';
const requestHeaders = { 'Accept-Encoding': 'identity' };
let trace = [];
let next = 0;
let attempts = 0;

function headerSubset(raw) {
  const pairs = [];
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i += 2) pairs.push([raw[i], raw[i + 1]]);
  } else {
    pairs.push(...Object.entries(raw ?? {}));
  }
  return Object.fromEntries(pairs.map(([key, value]) => [String(key).toLowerCase(), String(value)])
    .filter(([key]) => /^(content-type|content-length|server|retry-after|location|cf-mitigated)$/i.test(key)));
}

const address = request => ({ method: request.method, origin: request.origin, path: request.path });
subscribe('undici:request:create', ({ request }) => trace.push({ event: 'request', ...address(request) }));
subscribe('undici:request:headers', ({ request, response }) => trace.push({
  event: 'headers', ...address(request), status: response.statusCode, headers: headerSubset(response.headers),
}));
subscribe('undici:request:error', ({ request, error }) => trace.push({
  event: 'error', ...address(request), code: error?.code, name: error?.name, message: error?.message,
}));

function examine(body, media) {
  const bytes = Buffer.from(body);
  const result = { bytes: bytes.length, prefix200: bytes.subarray(0, 200).toString('utf8') };
  if (media.includes('html')) {
    return { ...result, title: body.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim().replace(/\s+/g, ' ').slice(0, 150) ?? null };
  }
  if (!media.includes('json')) return result;
  let data;
  try { data = JSON.parse(body); } catch { return result; }
  const item = data?.body ?? data;
  const rows = Array.isArray(item) ? item : [];
  return {
    ...result, count: Array.isArray(item) ? item.length : null,
    artists: rows.slice(0, 5).map(row => ({ id: row?.id ?? null, name: row?.name ?? null, deleted: row?.is_deleted ?? false })),
    pixiv: { id: item?.userId ?? item?.id ?? null, name: item?.name ?? null },
    error: data?.error ?? null, message: data?.message ?? null,
    dataKeys: item && !Array.isArray(item) && typeof item === 'object' ? Object.keys(item) : [],
    pixivIllustsCount: item?.illusts && typeof item.illusts === 'object' ? Object.keys(item.illusts).length : null,
    pixivIllustIdsCount: Array.isArray(item?.illustIds) ? item.illustIds.length : null,
  };
}

async function collect(id, url, port, layer, execute) {
  if (++attempts > 40) throw new Error('Request allowance reached');
  await delay(Math.max(0, next - Date.now()));
  trace = [];
  const started = new Date().toISOString();
  const result = await execute();
  const finished = new Date().toISOString();
  next = Date.now() + 1100;
  write({ id, url, port, layer, started, finished, result, trace });
  return result;
}

function write(record) {
  const line = JSON.stringify(record);
  appendFileSync(output, line + '\n', 'utf8');
  console.log(line);
}

async function request(id, url, port) {
  return collect(id, url, port, 'httpGet', async () => {
    const { body, ...response } = await httpGet(url, {
      egress: { kind: 'port', port }, headers: requestHeaders, timeoutMs: 12000,
    });
    const outcome = outcomeFromResponse(response);
    let classification;
    try { classification = classifyOutcome(outcome); } catch (error) { classification = { thrown: error.message }; }
    return { ...response, outcome, classification, body: examine(body, response.headers.contentType) };
  });
}

async function attempt(id, url, port) {
  const result = await request(id, url, port);
  if (result.status || !result.errorKind) return result;
  return request(id + '-retry', url, port);
}

async function adapter(id, url, port, execute) {
  const proxy = new ProxyAgent('http://127.0.0.1:' + port);
  setGlobalDispatcher(proxy);
  try {
    await collect(id, url, port, 'adapter', execute);
  } finally {
    await proxy.close();
  }
}

const yByName = name => y + '/artist.json?name=' + encodeURIComponent(name);
const dByName = name => d + '/artists.json?search[name]=' + encodeURIComponent(name);
const yClient = createMoebooruClient({ origin: y, headers: requestHeaders });
const dClient = createDanbooruClient({ origin: d, headers: requestHeaders });
const history = () => readFileSync(output, 'utf8').trim().split('\n').map(JSON.parse);

if (mode === 'follow-y') {
  const past = history();
  if (past.some(row => row.id === 'Y-name-live')) throw new Error('Y live comparison is already recorded');
  notBeforeLast(past);
  const candidate = past.find(row => row.id === 'Y-list').result.body.artists.find(row => !row.deleted && row.name);
  const url = yByName(candidate.name);
  await attempt('Y-name-live', url, 8377);
  await request('Y-name-same-live-url-refused', url, 49163);
  await adapter('Y-name-adapter-live', url, 8377, () => yClient.fetchArtist(candidate.name));
  await adapter('Y-name-adapter-refused', url, 49163, () => yClient.fetchArtist(candidate.name));
} else if (mode === 'prefix-y') {
  const past = history();
  if (past.some(row => row.id === 'Y-name-prefix-control')) throw new Error('Y prefix comparison is already recorded');
  notBeforeLast(past);
  const name = past.find(row => row.id === 'Y-name-adapter-live').result.artist.name.slice(0, -1);
  const url = yByName(name);
  await attempt('Y-name-prefix-control', url, 8377);
  await adapter('Y-name-prefix-adapter', url, 8377, () => yClient.fetchArtist(name));
} else if (mode === 'replay-d') {
  const past = history();
  const live = past.find(row => row.id === 'D-name-live');
  const missing = past.find(row => row.id === 'D-name-missing');
  const liveName = live.result.body.artists[0].name;
  const captured = new Map([[dByName(liveName), live], [dByName(nonexistentName), missing]]);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    const { result } = captured.get(String(url));
    const body = result.body.prefix200;
    if (result.status !== 200 || Buffer.byteLength(body) !== result.body.bytes) throw new Error('Expected a captured complete body');
    const response = new Response(body, { status: result.status, headers: { 'Content-Type': result.headers.contentType } });
    Object.defineProperty(response, 'url', { value: String(url) });
    return response;
  };
  try {
    for (const [label, name] of [['live', liveName], ['missing', nonexistentName]]) {
      write({ id: 'D-name-replay-' + label, layer: 'offline-replay', url: dByName(name), outboundRequests: 0,
        result: await dClient.fetchArtist(name) });
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
} else if (mode === 'initial') {
  const pixivLive = '18026';
  const pixivMissing = '180266666666';
  const pixivArtist = id => p + '/ajax/user/' + id + '?full=1';
  const pixivDirectory = id => p + '/ajax/user/' + id + '/profile/all';
  for (const [label, urlFor] of [
    ['user', pixivArtist], ['page', id => p + '/users/' + id],
    ['profile-route', id => p + '/ajax/user/' + id + '/profile'], ['directory', pixivDirectory],
  ]) {
    await attempt('P-' + label + '-live', urlFor(pixivLive), 7912);
    await attempt('P-' + label + '-missing', urlFor(pixivMissing), 7912);
  }
  await request('P-user-same-live-url-refused', pixivArtist(pixivLive), 49163);
  const clientP = createPixivClient({ headers: requestHeaders });
  for (const [label, uid, port] of [
    ['live', pixivLive, 7912], ['missing', pixivMissing, 7912], ['refused', pixivLive, 49163],
  ]) {
    await collect('P-directory-adapter-' + label, pixivDirectory(uid), port, 'adapter', async () => {
      const result = await clientP.fetchProfileAll(uid, { egress: { kind: 'port', port } });
      return { ...result, illustIdsCount: result.illustIds.length, illustIds: result.illustIds.slice(0, 5) };
    });
  }
  for (const [site, port, list, byName, client] of [
    ['Y', 8377, y + '/artist.json?limit=5', yByName, yClient],
    ['D', 7907, d + '/artists.json?limit=5', dByName, dClient],
  ]) {
    const discovery = await attempt(site + '-list', list, port);
    const candidate = discovery.body.artists?.find(row => !row.deleted && /^[a-z0-9_()-]{4,}$/i.test(row.name ?? ''));
    if (candidate) {
      await attempt(site + '-name-live', byName(candidate.name), port);
      await request(site + '-name-same-live-url-refused', byName(candidate.name), 49163);
    }
    await attempt(site + '-name-missing', byName(nonexistentName), port);
    for (const [label, name, proxyPort] of [
      ['live', candidate?.name, port], ['missing', nonexistentName, port], ['refused', candidate?.name, 49163],
    ]) {
      if (name) await adapter(site + '-name-adapter-' + label, byName(name), proxyPort, () => client.fetchArtist(name));
    }
  }
} else {
  throw new Error('Expected initial, follow-y, prefix-y, or replay-d');
}

function notBeforeLast(past) {
  const sent = past.filter(row => row.started);
  attempts = sent.length;
  next = Date.parse(sent.at(-1).finished) + 1100;
}
