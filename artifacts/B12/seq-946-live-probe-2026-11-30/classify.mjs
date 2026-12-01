import { spawn } from 'node:child_process';
import { subscribe } from 'node:diagnostics_channel';
import { once } from 'node:events';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { ProxyAgent, setGlobalDispatcher } from 'undici';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { classifyOutcome, outcomeFromResponse } from '../../../src/server/platform/failure.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';

const wirePath = new URL('./wire.jsonl', import.meta.url);
const outputPath = new URL('./code.jsonl', import.meta.url);
const readRows = url => existsSync(url) ? readFileSync(url, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
const wire = readRows(wirePath);
const httpLabels = new Set([
  'P-api-live', 'Y-api-live', 'D-api-live', 'D-api-restricted', 'local-refused',
  'P-image-missing-path-control', 'D-image-missing-path-control', 'Y-image-missing-key-control',
  'P-network-invalid', 'D-network-invalid',
]);
const codeCommand = ['node', 'artifacts/B12/seq-946-live-probe-2026-11-30/classify.mjs', ...process.argv.slice(2)];
const output = (type, data) => {
  const line = JSON.stringify({ type, ...data });
  appendFileSync(outputPath, line + '\n', 'utf8');
  console.log(line);
};
const get = id => wire.find(row => row.id === id);
const allowedP = wire.filter(row => /^P-port-/.test(row.id) && row.http === 200 && row.exit === 0 && row.data?.id).slice(0, 4).map(row => row.port);
const originCalls = readRows(outputPath).filter(row => row.started);
let recentFinish = Math.max(0, ...wire.map(row => Date.parse(row.finished)), ...originCalls.map(row => Date.parse(row.finished)));
let requests = wire.length + originCalls.length;
let networkEvents = [];
const briefError = error => error && {
  name: error.name, code: error.code ?? null, message: error.message, cause: error.cause && briefError(error.cause),
};
const reqInfo = request => ({ method: request.method, origin: request.origin, path: request.path });
subscribe('undici:request:create', ({ request }) => networkEvents.push({ type: 'request', ...reqInfo(request) }));
subscribe('undici:request:headers', ({ request, response }) => {
  const raw = response.headers;
  let entries = Object.entries(raw ?? {});
  if (Array.isArray(raw)) {
    entries = [];
    for (let i = 0; i < raw.length; i += 2) entries.push([raw[i], raw[i + 1]]);
  }
  const headers = entries.map(([name, value]) => [
    String(name), /^(set-cookie|proxy-authenticate)$/i.test(String(name)) ? '[redacted]' : String(value),
  ]);
  networkEvents.push({
    type: request.method === 'CONNECT' ? 'connect-headers' : 'response-headers',
    ...reqInfo(request), status: response.statusCode, headers,
  });
});
subscribe('undici:request:error', ({ request, error }) => {
  networkEvents.push({ type: 'error', ...reqInfo(request), error: briefError(error) });
});

async function capture(type, sample, call) {
  if (readRows(outputPath).some(row => row.type === type && row.id === sample.id)) throw new Error('Evidence label already present: ' + sample.id);
  if (requests >= 60) throw new Error('Total request allowance exhausted');
  await delay(Math.max(0, recentFinish + 1100 - Date.now()));
  requests++;
  networkEvents = [];
  const started = new Date().toISOString();
  let result;
  try {
    result = await call();
  } catch (error) {
    result = { thrown: briefError(error) };
  }
  recentFinish = Date.now();
  output(type, { ...sample, command: codeCommand, started, finished: new Date(recentFinish).toISOString(), result, networkEvents });
  return result;
}

function classification(outcome) {
  try { return classifyOutcome(outcome); } catch (error) { return { thrown: error.message }; }
}

async function classifyHttp(row) {
  const headers = { 'Accept-Encoding': 'identity', ...(row.ref ? { Referer: row.ref } : {}) };
  const egress = row.port ? { kind: 'port', port: row.port } : { kind: 'direct' };
  const binary = row.id.includes('-image-');
  const timeoutMs = row.timeoutMs ?? 12000;
  return capture('httpGet', { id: row.id, url: row.url, port: row.port, ref: row.ref, timeoutMs, binary }, async () => {
    const { body, ...result } = await httpGet(row.url, { timeoutMs, headers, egress, binary });
    const outcome = outcomeFromResponse(result);
    const bytes = Buffer.from(body);
    const image = binary && /^image\//i.test(result.headers.contentType);
    return {
      ...result, outcome, classification: classification(outcome), bytes: bytes.length,
      bodyPrefix200: image ? null : bytes.subarray(0, 200).toString('utf8'),
      imagePrefix16Hex: image ? bytes.subarray(0, 16).toString('hex') : null,
    };
  });
}

async function adapter(sample, invoke) {
  const dispatcher = new ProxyAgent('http://127.0.0.1:' + sample.port);
  setGlobalDispatcher(dispatcher);
  try {
    await capture('adapter', { ...sample, ref: null }, invoke);
  } finally {
    await dispatcher.close();
  }
}

const baseY = 'https://yande.re';
const baseD = 'https://danbooru.donmai.us';
const headers = { 'Accept-Encoding': 'identity' };

if (process.argv[2] === 'http') {
  const rows = wire.filter(row => httpLabels.has(row.id) || /-api-missing-|-image-live$/.test(row.id));
  for (const row of rows) {
    if (row.id.startsWith('P-api-missing-') && row.exit && row.port !== allowedP[3] && allowedP[3]) {
      await classifyHttp({ ...row, port: allowedP[3] });
    } else {
      await classifyHttp(row);
    }
  }
} else if (process.argv[2] === 'adapters') {
  const measured = readRows(outputPath);
  for (const row of wire.filter(row => row.id.startsWith('P-api-missing-'))) {
    const second = measured.find(item => item.type === 'httpGet' && item.id === row.id);
    if (!second?.result?.status && row.exit) continue;
    const id = new URL(row.url).pathname.split('/').at(-1);
    const port = second?.result?.status ? second.port : row.port;
    if (!port) continue;
    const client = createPixivClient({ headers });
    await adapter({ id: row.id, port, url: row.url, method: 'pixiv.fetchIllust' },
      () => client.fetchIllust(id, { egress: { kind: 'port', port } }));
  }
  const clientY = createMoebooruClient({ origin: baseY, headers });
  await adapter({ id: 'Y-api-missing-999999999', port: 8377, url: get('Y-api-missing-999999999').url, method: 'yandere.fetchPosts' },
    () => clientY.fetchPosts({ tags: 'id:999999999', limit: 1 }));
  const clientD = createDanbooruClient({ origin: baseD, headers });
  await adapter({ id: 'D-list-missing', port: 7907, url: get('D-list-missing').url, method: 'danbooru.fetchPosts' },
    () => clientD.fetchPosts({ tags: 'id:2000000000', limit: 1 }));
} else if (process.argv[2] === 'local') {
  const sockets = new Set();
  const server = createServer(socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('data', () => {}); // Keep the loopback TCP connection open without sending HTTP headers.
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const command = ['curl.exe', '-q', '--silent', '--show-error', '--retry', '0', '--proxy', '',
    '--max-time', '1.5', '--output', 'NUL', '--write-out', 'http_code=%{http_code}', url];
  try {
    await capture('curl', { id: 'local-timeout', url, port: null, ref: null, curlCommand: command }, async () => {
      const child = spawn(command[0], command.slice(1), { windowsHide: true });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', chunk => { stdout += chunk; });
      child.stderr.on('data', chunk => { stderr += chunk; });
      const [exit] = await once(child, 'close');
      return { exit, stdout, stderr: stderr.trimEnd() };
    });
    await classifyHttp({ id: 'local-timeout', url, port: null, ref: null, timeoutMs: 1500 });
  } finally {
    for (const socket of sockets) socket.destroy();
    server.close();
  }
  for (const outcome of ['source_confirmed_deleted', 'http_404', 'http_403', 'ok']) {
    output('classification-control', { outcome, result: classification(outcome), command: codeCommand });
  }
  const response = { status: 403, headers: {} };
  const outcome = outcomeFromResponse(response);
  output('response-classification-control', { response, outcome, result: classification(outcome), command: codeCommand });
} else if (process.argv[2] === 'replay') {
  const sample = get('D-list-missing');
  const nativeFetch = globalThis.fetch;
  if (sample.http !== 200 || sample.prefix200 !== '[]' || sample.received !== 2) {
    throw new Error('Expected a complete captured response from the Danbooru list endpoint');
  }
  let intercepted = 0;
  globalThis.fetch = async url => {
    if (String(url) !== sample.url) throw new Error('Unexpected URL in offline replay');
    intercepted++;
    const response = new Response(sample.prefix200, {
      status: sample.http,
      headers: { 'Content-Type': sample.contentType, 'Content-Length': String(sample.received) },
    });
    Object.defineProperty(response, 'url', { value: sample.url });
    return response;
  };
  try {
    const result = await createDanbooruClient({ origin: baseD }).fetchPosts({ tags: 'id:2000000000', limit: 1 });
    output('adapter-replay', { id: sample.id, url: sample.url, capturedPort: sample.port, outboundRequests: 0,
      intercepted, response: { status: sample.http, body: sample.prefix200 }, result, command: codeCommand });
  } finally {
    globalThis.fetch = nativeFetch;
  }
} else {
  throw new Error('Expected stage: http, adapters, local, replay');
}
