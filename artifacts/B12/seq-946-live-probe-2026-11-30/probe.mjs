import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const evidence = new URL('./wire.jsonl', import.meta.url);
const p = 'https://www.pixiv.net';
const y = 'https://yande.re';
const d = 'https://danbooru.donmai.us';
const referer = p + '/';
const ranking = p + '/ranking.php?mode=daily&content=illust&format=json';
const yList = y + '/post.json?tags=rating%3Asafe&limit=5';
const dList = d + '/posts.json?tags=rating%3Ageneral&limit=5';

function records() {
  try {
    return readFileSync(evidence, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function record(data) {
  const line = JSON.stringify(data);
  appendFileSync(evidence, line + '\n', 'utf8');
  console.log(line);
}

async function request(id, url, { port = null, ref = null, seconds = 15, analyze = () => null } = {}) {
  const prior = records();
  if (prior.some(row => row.id === id)) throw new Error('Evidence label already present: ' + id);
  if (prior.length >= 39) throw new Error('Wire request allowance exhausted');
  const last = prior.at(-1);
  if (last) await delay(Math.max(0, Date.parse(last.finished) + 1100 - Date.now()));
  const directory = mkdtempSync(join(tmpdir(), 'b12-946-'));
  const headerPath = join(directory, 'headers');
  const bodyPath = join(directory, 'body');
  const flags = [
    '-q', '--silent', '--show-error', '--retry', '0',
    '--connect-timeout', '5', '--max-time', String(seconds),
    '--max-filesize', '16777216', '--proxy', port === null ? '' : 'http://127.0.0.1:' + port,
    '--noproxy', '',
    '--header', 'Accept-Encoding: identity',
  ];
  if (ref) flags.push('--referer', ref);
  flags.push('--dump-header', headerPath, '--output', bodyPath,
    '--write-out', '%{json}', url);
  const started = new Date().toISOString();
  try {
    const result = spawnSync('curl.exe', flags, { encoding: 'utf8', windowsHide: true });
    if (result.error) throw result.error;
    const finished = new Date().toISOString();
    const meta = JSON.parse(result.stdout);
    const headers = (existsSync(headerPath) ? readFileSync(headerPath, 'utf8') : '')
      .replace(/^(set-cookie|proxy-authenticate):[^\r\n]*/gim, '$1: [redacted]');
    let bytes = Buffer.alloc(0);
    if (meta.size_download) bytes = readFileSync(bodyPath);
    const blocks = headers.trimEnd().split(/\r?\n\r?\n/).filter(Boolean);
    const originHeaders = meta.response_code ? (blocks.at(-1) ?? '') : '';
    const pick = name => originHeaders.match(new RegExp('^' + name + ': *([^\\r\\n]*)', 'im'))?.[1] ?? null;
    const firstText = bytes.subarray(0, 200);
    const image = /^image\//i.test(pick('content-type') ?? '');
    let parsed = null;
    if (/json/i.test(pick('content-type') ?? '')) {
      try { parsed = JSON.parse(bytes.toString('utf8')); } catch { /* Actual bytes are still recorded. */ }
    }
    record({
      id, started, finished, port, ref, command: ['curl.exe', ...flags], url,
      exit: result.status, http: meta.response_code || null, connectHttp: meta.http_connect || null,
      location: pick('location'), stderr: result.stderr.trimEnd(), headers,
      contentType: pick('content-type'), contentLength: pick('content-length'),
      retryAfter: pick('retry-after'), server: pick('server'),
      received: bytes.length,
      prefix16Hex: image ? bytes.subarray(0, 16).toString('hex') : null,
      prefix200: image ? null : firstText.toString('utf8'),
      prefix200Hex: image ? null : firstText.toString('hex'),
      data: analyze(parsed),
    });
  } finally {
    rmSync(headerPath, { force: true });
    rmSync(bodyPath, { force: true });
    rmdirSync(directory);
  }
}

const chooseP = body => {
  const row = body?.contents?.find(post => post.illust_id && Number(post.illust_type) === 0 && !post.illust_content_type?.sexual);
  return row ? { id: String(row.illust_id) } : null;
};
const chooseList = body => {
  if (!Array.isArray(body)) return null;
  const row = body.filter(post => post.file_url && post.id).sort((a, b) => (a.file_size ?? Infinity) - (b.file_size ?? Infinity))[0];
  return { count: body.length, selected: row ? { id: String(row.id), original: row.file_url, fileSize: row.file_size ?? null } : null };
};
const work = body => {
  if (Array.isArray(body)) return chooseList(body);
  if (!body || typeof body !== 'object') return null;
  const source = body.body && typeof body.body === 'object' ? body.body : body;
  return {
    keys: Object.keys(body), id: source.id ?? source.illustId ?? null,
    original: source.urls?.original ?? source.file_url ?? null,
    error: body.error ?? null, message: body.message ?? body.reason ?? null,
    isBanned: source.is_banned ?? null, isDeleted: source.is_deleted ?? null,
    status: source.status ?? null,
  };
};
const usableP = () => records().filter(row => /^P-port-/.test(row.id) && row.http === 200 && row.exit === 0 && row.data?.id);
const byId = id => records().find(row => row.id === id);

if (process.argv[2] === 'ports') {
  for (let port = 7911; port <= 7918; port++) {
    if (byId('P-port-' + port)) continue;
    await request('P-port-' + port, ranking, { port, analyze: chooseP });
  }
  await request('Y-list', yList, { port: 8377, analyze: chooseList });
  await request('D-list', dList, { port: 7907, analyze: chooseList });
} else if (process.argv[2] === 'api') {
  const ports = usableP().slice(0, 4);
  if (ports.length) {
    const primary = ports[0];
    await request('P-api-live', p + '/ajax/illust/' + primary.data.id, { port: primary.port, analyze: work });
    for (const [index, id] of ['110796015', '120000000', '135000000'].entries()) {
      await request('P-api-missing-' + id, p + '/ajax/illust/' + id,
        { port: ports[index % ports.length].port, analyze: work });
    }
  }
  for (const [site, missing, port, postUrl] of [
    ['Y', '999999999', 8377, id => y + '/post.json?tags=id%3A' + id + '&limit=1'],
    ['D', '2000000000', 7907, id => d + '/posts/' + id + '.json'],
  ]) {
    const sample = byId(site + '-list')?.data?.selected;
    if (sample) await request(site + '-api-live', postUrl(sample.id), { port, analyze: work });
    await request(site + '-api-missing-' + missing, postUrl(missing), { port, analyze: work });
  }
  await request('D-list-missing', d + '/posts.json?tags=id%3A2000000000&limit=1', { port: 7907, analyze: work });
} else if (process.argv[2] === 'images') {
  for (const site of ['P', 'Y', 'D']) {
    const live = byId(site + '-api-live');
    const url = live?.data?.original ?? live?.data?.selected?.original;
    if (!url || !/^https:\/\//.test(url)) continue;
    const options = { port: live.port, ref: site === 'P' ? referer : null };
    await request(site + '-image-live', url, options);
    const missing = new URL(url);
    const slash = missing.pathname.lastIndexOf('/');
    const suffix = missing.pathname.slice(missing.pathname.lastIndexOf('.'));
    missing.pathname = missing.pathname.slice(0, slash + 1) + (site === 'P' ? '9999999999_p0' : '94694694694694694694694694694694') + suffix;
    await request(site + '-image-missing-path-control', missing.href, options);
  }
} else if (process.argv[2] === 'controls') {
  const live = byId('P-api-live');
  if (live?.data?.id) {
    await request('P-api-invalid-route-control', live.url + '/seq-946-no-such-route', { port: live.port, analyze: work });
  }
  await request('D-list-banned', d + '/posts.json?tags=is%3Abanned&limit=1', { port: 7907, analyze: body => ({
    count: Array.isArray(body) ? body.length : null, sample: work(body?.[0]),
  }) });
  const restrictedD = byId('D-list-banned')?.data?.sample;
  if (restrictedD?.id && restrictedD.isBanned === true) {
    await request('D-api-restricted', d + '/posts/' + restrictedD.id + '.json', { port: 7907, analyze: work });
  }
} else if (process.argv[2] === 'invalid') {
  for (const [site, port] of [['P', usableP()[0]?.port], ['Y', 8377], ['D', 7907]]) {
    if (port) await request(site + '-network-invalid', 'https://xxx.invalid/', { port });
  }
  await request('local-refused', 'http://127.0.0.1:49163/', { seconds: 4 });
} else if (process.argv[2] === 'additional') {
  const yFile = new URL(byId('Y-image-live').url);
  yFile.pathname = yFile.pathname.replace(/\/image\/[^/]+\//, '/image/94694694694694694694694694694694/');
  await request('Y-image-missing-key-control', yFile.href, { port: 8377 });
  for (const [site, origin, listPath, query, postUrl, isDeleted, port] of [
    ['Y', y, '/post.json', 'status:deleted', id => '/post.json?tags=id%3A' + id + '&limit=1', item => item?.status === 'deleted', 8377],
    ['D', d, '/posts.json', 'is:deleted rating:general', id => '/posts/' + id + '.json', item => item?.isDeleted === true, 7907],
  ]) {
    const listUrl = new URL(listPath, origin);
    listUrl.search = new URLSearchParams({ tags: query, limit: '1' });
    await request(site + '-list-deleted-control', listUrl.href, { port, analyze: body => ({
      count: Array.isArray(body) ? body.length : null, sample: work(body?.[0]),
    }) });
    const sample = byId(site + '-list-deleted-control')?.data?.sample;
    if (sample?.id && isDeleted(sample)) {
      await request(site + '-api-deleted-control', origin + postUrl(sample.id), { port, analyze: work });
      if (sample.original && /^https:\/\//.test(sample.original)) {
        await request(site + '-image-deleted-control', sample.original, { port });
      }
    }
  }
} else if (process.argv[2] === 'one') {
  const [, , , id, url, port, ref] = process.argv;
  await request(id, url, { port: Number(port), ref: ref ?? null, analyze: work });
} else {
  throw new Error('Expected stage: ports, api, images, controls, invalid, additional, one');
}
