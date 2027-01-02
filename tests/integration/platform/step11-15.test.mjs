import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { createGalleryCatalog } from '../../../src/server/platform/gallery-catalog.js';
import { createNodeCooldown } from '../../../src/server/platform/node-cooldown.js';
import { createNodeFailover } from '../../../src/server/platform/node-failover.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { setTimeout as sleep } from 'node:timers/promises';
import { fixture } from './_gallery-accounts.mjs';
import { extractGallery, galleryResponse } from '../../../src/server/platform/gallery-process.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';

const dir = mkdtempSync(join(tmpdir(), 'gallery-contract-'));
const prior = process.env.PYTHONPATH;
process.env.PYTHONPATH = dir;
test.after(() => {
  if (prior === undefined) delete process.env.PYTHONPATH;
  else process.env.PYTHONPATH = prior;
});
// Only replace the external HTTP boundary. The worker, protocol and processes are real.
writeFileSync(join(dir, 'sitecustomize.py'), `
import os, time, requests
from pathlib import Path
root = Path(__file__).parent
def send(self, request, **kwargs):
    pid = str(os.getpid())
    response = requests.Response()
    response.status_code = 200
    response.url = request.url
    if '/orphan' in request.url:
        (root / ('orphan-' + pid)).touch()
        time.sleep(12)
    cookie = request.headers.get('Cookie', '')
    gate = None
    if '/hold' in request.url:
        gate = 'hold'
    elif '/busy-detail' in request.url:
        gate = 'detail'
    elif 'busy-probe' in cookie:
        gate = 'verify'
    if gate:
        (root / (gate + '-' + pid)).touch()
        for _ in range(500):
            if (root / ('release-' + gate)).exists():
                break
            time.sleep(.02)
        else:
            (root / ('expired-' + gate)).touch()
    if 'createSession' in request.url:
        if (root / 'expired').exists():
            response.status_code = 401
            body = '{"error":"AuthenticationRequired"}'
        else:
            body = '{"accessJwt":"fixture","refreshJwt":"refresh"}'
    elif 'fault502' in cookie or 'fault429' in cookie:
        response.status_code = 502 if 'fault502' in cookie else 429
        response.headers['retry-after'] = '9'
        body = 'blocked'
    elif 'ambiguous' in cookie:
        body = '{"ok":1,"statuses":[]}' if '/ajax/feed/friendstimeline' in request.url else '{"ok":1,"data":{}}'
    elif 'weibo.com' in request.url:
        (root / ('probe-' + pid)).touch()
        body = '{"ok":1,"data":{"user":{"idstr":"123"}}}' if '/get_config' in request.url else '{"ok":1,"data":{"idstr":"123"}}'
    elif 'deviantart.com' in request.url:
        body = '<script>window.__CSRF_TOKEN__="anon";const route="/logout"</script>'
    elif '/post.json' in request.url:
        body = '[{"id":71,"created_at":1234567,"tags":"cat","file_url":"/full/71.jpg"}]'
    else:
        body = pid
    response._content = body.encode()
    return response
requests.adapters.HTTPAdapter.send = send
`);

function verify(platform, domain, proxy = null) {
  return Array.fromAsync(extractGallery({ platform, verify: true, proxy,
    auth: { domain, cookies: { SUB: 'fixture' } } })).then(rows => rows[0].loginState);
}

test('504 DA anonymous CSRF and script paths cannot prove login', async () => {
  assert.equal(await verify('DEVIANTART', 'deviantart.com'), 'unknown');
});

test('504 ambiguous Weibo config needs a successful authenticated timeline', async () => {
  const [result] = await Array.fromAsync(extractGallery({ platform: 'WEIBO', verify: true,
    auth: { domain: 'weibo.com', cookies: { SUB: 'ambiguous' } }, proxy: null }));
  assert.equal(result.loginState, 'valid');
});

test('239 independent cooldown deadlines wake only the recovered ports', async t => {
  const cooldown = createNodeCooldown();
  const recovered = [];
  const controller = { groups: async () => new Map([1, 2].map(port =>
    [port, { type: 'Selector', now: 'fixed' + port, all: ['fixed' + port] }])) };
  const failover = createNodeFailover({ scope: 'WEIBO', cooldown, runtimeOf: async () => ({ controller }),
    onNodeRecovered: event => recovered.push(...event.ports) });
  t.after(() => { failover.dispose(); cooldown.dispose(); });
  await failover.handleTransportFault({ port: 1, cooldownMs: 60 });
  await failover.handleTransportFault({ port: 2, cooldownMs: 5000 });
  await sleep(160);
  assert.deepEqual(recovered, [1]);
});

for (const status of [502, 429]) {
  test('504 worker to catalog retains HTTP ' + status, async t => {
    const pool = fixture(t).load();
    pool.save({ platform: 'WEIBO', accountUid: 'test', credential: 'SUB=fault' + status + '; SUBP=b' });
    const catalog = createGalleryCatalog(() => assert.fail('unverified'), 'WEIBO', 'https://weibo.com', pool);
    const result = await catalog('31', { kind: 'port', port: 18100 + status });
    assert.equal(result.status, status);
    assert.equal(result.outcome, status === 429 ? 'http_429' : 'connection');
    if (status === 429) assert.equal(result.retryAfter, '9');
  });
}

test('504 lapsed port binding stays excluded until successful re-verification', async t => {
  let verdict = 'lapsed';
  const { db, pool } = fixture(t, async () => verdict);
  const { id } = pool.save({ platform: 'BLUESKY', accountUid: 'artist.test', credential: 'test-pass' });
  const ports = createSitePorts({ db, pool: createPortPool(), wake() {} });
  ports.link('BLUESKY', 7897, 'artist.test', true);
  await pool.verify(id);
  await assert.rejects(ports.run('BLUESKY', () => assert.fail('lapsed')), { outcome: 'no_eligible_port' });
  verdict = 'valid';
  await pool.verify(id);
  assert.equal(await ports.run('BLUESKY', route => route.accountUid), 'artist.test');
});

test('504 explicit Bluesky recheck must observe revocation after success', async t => {
  const pool = fixture(t).load();
  const { id } = pool.save({ platform: 'BLUESKY', accountUid: 'artist.test', credential: 'test-pass' });
  assert.equal((await pool.verify(id, null)).loginState, 'valid');
  writeFileSync(join(dir, 'expired'), '');
  assert.equal((await pool.verify(id, null)).loginState, 'lapsed');
});

test('594 abrupt parent loss terminates a blocked worker', async () => {
  const entry = new URL('../../../src/server/platform/gallery-process.js', import.meta.url);
  const parent = spawn(process.execPath, ['--input-type=module', '-e',
    `import { galleryResponse } from '${entry}';
     await galleryResponse('Y', 'https://yande.re/orphan', { timeoutMs: 20000 });`],
    { windowsHide: true, stdio: 'ignore' });
  const pid = () => Number(readdirSync(dir).find(name => name.startsWith('orphan-'))?.slice(7));
  try {
    for (let i = 0; i < 150 && !pid(); i++) await sleep(40);
    assert.ok(pid());
  } finally {
    parent.kill('SIGKILL');
  }
  function alive() {
    try { process.kill(pid(), 0); return true; } catch { return false; }
  }
  for (let i = 0; i < 75 && alive(); i++) await sleep(40);
  assert.equal(alive(), false);
});

test('504 Weibo authenticated user evidence and repeat probes reuse a process', async () => {
  const states = [];
  for (let i = 0; i < 2; i++) states.push(await verify('WEIBO', 'weibo.com'));
  assert.deepEqual(states, ['valid', 'valid']);
  assert.equal(readdirSync(dir).filter(name => name.startsWith('probe-')).length, 1);
});

for (const [detail, outcome] of [
  [{ httpStatus: 502 }, 'connection'], [{ reason: 'ConnectTimeout' }, 'timeout'],
  [{ httpStatus: 404, reason: 'HttpError' }, 'read_failed'],
  [{ httpStatus: 202 }, 'http_403'], [{ httpStatus: 403 }, 'http_403'],
  [{ httpStatus: 429, retryAfter: '7' }, 'http_429'], [{ reason: 'invalid_json' }, 'read_failed'],
]) {
  test('504 probe classification ' + JSON.stringify(detail), async t => {
    const { pool } = fixture(t, async () => ({ loginState: 'unknown', ...detail }));
    pool.save({ platform: 'WEIBO', accountUid: 'test', credential: 'SUB=a; SUBP=b' });
    await assert.rejects(pool.run('WEIBO', null, () => assert.fail('unverified')), {
      outcome, ...(detail.httpStatus && { status: detail.httpStatus }),
      ...(detail.retryAfter && { retryAfter: detail.retryAfter }),
    });
    assert.equal(pool.list()[0].loginState, 'unknown');
  });
}

test('239 thrown timeout and disconnect switch once, verified exit resumes traffic', async t => {
  const { db } = fixture(t);
  const faults = [];
  const ports = createSitePorts({ db, pool: createPortPool(), wake() {},
    launch: async ({ ready }) => { ready('8.8.8.8', 'first'); return new Promise(() => {}); },
    onTransportFault: event => faults.push(event) });
  ports.add({ source: 'WEIBO', port: 8800 });
  const run = fn => ports.run('WEIBO', fn, { onlyPort: 8800 });
  for (const code of ['ETIMEDOUT', 'ECONNRESET']) {
    await assert.rejects(run(async () => { throw Object.assign(Error(), { code }); }), { code });
  }
  await sleep(0);
  assert.deepEqual(faults.map(e => e.exitKey), ['8.8.8.8']);
  ports.updateExit(8800, '8.8.4.4', 'second');
  assert.equal(await run(async () => ports.exit(8800).ip), '8.8.4.4');
});

test('239 immediate 502 respects node cooldown, ignores late errors from old exits', async t => {
  const { db } = fixture(t);
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100000 });
  const events = [];
  const ports = createSitePorts({ db, pool: createPortPool(), wake() {},
    launch: async ({ ready }) => { ready('8.8.8.8', 'first'); return new Promise(() => {}); },
    onTransportFault: event => {
      events.push(event.exitKey);
      return { switched: false, reason: 'all_nodes_cooling', waitMs: 40000 };
    } });
  ports.add({ source: 'WEIBO', port: 8800 });
  const run = fn => ports.run('WEIBO', fn, { onlyPort: 8800 });
  await run(() => ({ ok: false, status: 502 }));
  await Promise.resolve();
  assert.deepEqual(events, ['8.8.8.8']);
  let started = false;
  const late = Promise.withResolvers();
  const next = run(() => { started = true; return late.promise; });
  t.mock.timers.tick(20000);
  assert.equal(started, false);
  t.mock.timers.tick(20001);
  assert.equal(started, true);
  ports.updateExit(8800, '8.8.4.4', 'second');
  late.resolve({ ok: false, status: 502 });
  await next;
  assert.deepEqual(events, ['8.8.8.8']);
});

test('594 a saturated port reserves foreground capacity and leaves other ports runnable', async () => {
  const proxy = 'http://127.0.0.1:19000';
  const get = (tier, path) => galleryResponse('Y', 'https://yande.re/' + path,
    { proxy, timeoutMs: 20000 }, { tier }).then(r => r.text());
  const jobs = Array.from({ length: 10 }, () => get('background', 'hold'));
  const count = () => readdirSync(dir).filter(name => name.startsWith('hold-')).length;
  try {
    for (let i = 0; i < 200 && count() < 6; i++) await sleep(40);
    const foreground = await get('detail', 'visible');
    assert.match(foreground, /^\d+$/);
    assert.equal(count(), 6);
    const controllers = Array.from({ length: 60 }, () => new AbortController());
    const queued = Promise.allSettled(controllers.map(({ signal }) =>
      galleryResponse('Y', 'https://yande.re/queued', { proxy, timeoutMs: 10000 }, { signal })));
    let catalog;
    try {
      const overflow = await httpGet('https://yande.re/overflow', {
        gallerySource: 'Y', egress: { kind: 'port', port: 19000 }, timeoutMs: 1000 });
      assert.equal(overflow.errorKind, 'gallery_unavailable');
      const sibling = await galleryResponse('Y', 'https://yande.re/sibling',
        { proxy: 'http://127.0.0.1:19001', timeoutMs: 10000 }, { tier: 'background' });
      assert.match(await sibling.text(), /^\d+$/);
      // A full Y queue must leave another site's background traffic runnable.
      const other = await galleryResponse('D', 'https://danbooru.donmai.us/posts.json',
        { proxy: null, timeoutMs: 10000 }, { tier: 'background' });
      assert.match(await other.text(), /^\d+$/);
      assert.equal(readdirSync(dir).includes('expired-hold'), false);
      assert.equal(await verify('WEIBO', 'weibo.com'), 'valid');
      assert.equal(count(), 6);
      catalog = Array.fromAsync(extractGallery({
        platform: 'Y', url: 'moebooru:http://127.0.0.1/post?tags=cat', proxy,
      })).then(rows => rows[0].file_url, error => error.outcome);
      await new Promise(setImmediate);
    } finally {
      controllers.forEach(controller => controller.abort());
      assert.ok((await queued).every(item => item.status === 'rejected'));
    }
    writeFileSync(join(dir, 'release-hold'), '');
    assert.equal(await catalog, 'http://127.0.0.1/full/71.jpg');
  } finally {
    writeFileSync(join(dir, 'release-hold'), '');
    await Promise.all(jobs);
  }
});

for (const [gate, slots] of [['detail', 8], ['verify', 2]]) {
  test('594/504 saturated ' + gate + ' requests leave a sibling port independent', async () => {
    const sibling = 'http://127.0.0.1:19501';
    const held = Promise.allSettled(Array.from({ length: slots }, () => {
      const proxy = 'http://127.0.0.1:19500';
      if (gate === 'detail') {
        return galleryResponse('Y', 'https://yande.re/busy-detail',
          { proxy, timeoutMs: 20000 }, { tier: 'detail' });
      }
      return Array.fromAsync(extractGallery({ platform: 'WEIBO', verify: true, proxy,
        auth: { domain: 'weibo.com', cookies: { SUB: 'busy-probe' } } }));
    }));
    const count = () => readdirSync(dir).filter(name => name.startsWith(gate + '-')).length;
    try {
      for (let i = 0; i < 200 && count() < slots; i++) await sleep(40);
      assert.equal(count(), slots);
      if (gate === 'detail') {
        const response = await galleryResponse('Y', 'https://yande.re/sibling',
          { proxy: sibling, timeoutMs: 10000 }, { tier: 'detail' });
        assert.match(await response.text(), /^\d+$/);
      } else {
        assert.equal(await verify('WEIBO', 'weibo.com', sibling), 'valid');
      }
      assert.equal(readdirSync(dir).includes('expired-' + gate), false);
    } finally {
      writeFileSync(join(dir, 'release-' + gate), '');
      assert.ok((await held).every(result => result.status === 'fulfilled'));
    }
  });
}
