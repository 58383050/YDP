import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createSiteLauncher } from '../../../src/server/platform/site-node.js';
import { createPixivPreference } from '../../../src/server/platform/pixiv-node-probe.js';
import { createClashNodeReader, nodeAlias } from '../../../src/server/platform/clash-node.js';
import * as labels from '../../../src/web/dashboard/labels.js';
import { listenFree } from '../_listen.js';

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(resolve));
}

async function advanceTimers(timers, ms) {
  timers.tick(ms);
  for (let i = 0; i < 6; i += 1) await flushMicrotasks();
}

function makeDb(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  createPriorityResolver(db).registerGalleryBoorus();
  t.after(() => db.close());
  return db;
}

test('Ruling 1: default proxy ports (e.g. G 7897) skip exit verification, label as 默认代理, never pending, never block startup', (t) => {
  const db = makeDb(t);
  const repository = createCrawlRepository(db);
  const pool = createPortPool();
  const launched = [];
  const sitePorts = createSitePorts({
    db,
    pool,
    wake() {},
    credentials: () => ({ cookies: 'ok' }),
    launch: async (opts) => {
      launched.push([opts.source, opts.port]);
    },
  });

  const ac = new AbortController();
  t.after(() => ac.abort());
  sitePorts.restore(ac.signal);

  assert.deepEqual(launched, [], 'restore must never probe default ports');
  assert.equal(sitePorts.capacity('G'), 1, 'G default port 7897 is immediately usable without probing');
  assert.equal(sitePorts.isDefault?.('G', 7897), true);
  assert.equal(sitePorts.isDefault?.('Y', 8377), true);
  assert.equal(sitePorts.isDefault?.('D', 7907), true);
  assert.equal(sitePorts.isDefault?.('P', 7911), false, 'Pixiv candidate ports still require exit verification');

  // Add non-default G 8000 (stays probing until verified)
  sitePorts.add({ source: 'G', port: 8000 });
  assert.deepEqual(launched, [['G', 8000]]);

  const observer = createPortObserver({ repository, pool, sitePorts, candidates: [7911] });
  const view = observer.portsView();
  const gDefault = view.other.find((row) => row.source === 'G' && row.port === 7897);
  const gCustom = view.other.find((row) => row.source === 'G' && row.port === 8000);
  const p7911 = view.pixiv.find((row) => row.port === 7911);

  assert.equal(gDefault.defaultProxy, true, 'G 7897 must be flagged as defaultProxy');
  assert.notEqual(gDefault.status, 'pending', 'G 7897 must not show pending/待确认');
  assert.equal(gCustom.defaultProxy, false, 'G 8000 non-default port is not defaultProxy');
  assert.equal(gCustom.status, 'pending', 'unverified G 8000 remains pending until verified');
  assert.equal(p7911.status, 'pending', 'unverified Pixiv 7911 still remains pending');

  assert.equal(labels.EXIT_DEFAULT_PROXY, '默认代理');
  const statusVue = fs.readFileSync(
    path.resolve(import.meta.dirname, '../../../src/web/dashboard/PortCardStatus.vue'),
    'utf8',
  );
  assert.match(statusVue, /EXIT_DEFAULT_PROXY/, 'PortCardStatus.vue must render EXIT_DEFAULT_PROXY for default ports');
});

test('Ruling 2: multi-site shared non-default port probes once globally and reuses verified IP across all sharing sites', async (t) => {
  const db = makeDb(t);
  const repository = createCrawlRepository(db);
  const pool = createPortPool();
  const launchCalls = [];
  const pendingReady = new Map();
  let wakes = 0;

  const sitePorts = createSitePorts({
    db,
    pool,
    wake() { wakes += 1; },
    credentials: () => ({ cookies: 'ok' }),
    launch: async ({ source, port, signal, ready }) => {
      launchCalls.push({ source, port });
      pendingReady.set(port, { ready, signal });
      await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
    },
  });

  // Two gallery/first-party sites share non-default port 8000
  sitePorts.add({ source: 'G', port: 8000 });
  sitePorts.add({ source: 'R34', port: 8000 });
  assert.equal(launchCalls.length, 1, 'sharing port 8000 across G and R34 must only launch ONE probe');

  // Verify port 8000 once -> both G and R34 immediately get the IP
  assert.equal(pendingReady.get(8000).ready('45.67.89.10'), true);
  assert.equal(sitePorts.capacity('G'), 2);
  assert.equal(sitePorts.capacity('R34'), 2);

  const observer = createPortObserver({ repository, pool, sitePorts, candidates: [7911] });
  const other = observer.portsView().other;
  const g8000 = other.find((row) => row.source === 'G' && row.port === 8000);
  const r34_8000 = other.find((row) => row.source === 'R34' && row.port === 8000);
  assert.equal(g8000.exit?.ip, '45.67.89.10');
  assert.equal(r34_8000.exit?.ip, '45.67.89.10');
  assert.equal(g8000.selection, 'ready');
  assert.equal(r34_8000.selection, 'ready');

  // A third site added to already-verified 8000 reuses IP immediately with ZERO new probes
  const wakesBefore = wakes;
  sitePorts.add({ source: 'TWITTER', port: 8000 });
  assert.equal(launchCalls.length, 1, 'adding TWITTER to verified port 8000 must not re-probe');
  assert.equal(sitePorts.capacity('TWITTER'), 2);
  assert.ok(wakes > wakesBefore);

  // Removing one sharing site keeps port 8000 alive for the remaining sites
  sitePorts.remove({ source: 'R34', port: 8000 });
  assert.equal(pendingReady.get(8000).signal.aborted, false, 'port 8000 lane stays alive while G/TWITTER use it');
  assert.equal(sitePorts.capacity('G'), 2);
  assert.equal(sitePorts.capacity('R34'), 1);

  // Removing all remaining sharing sites finally aborts the lane
  sitePorts.remove({ source: 'G', port: 8000 });
  sitePorts.remove({ source: 'TWITTER', port: 8000 });
  assert.equal(pendingReady.get(8000).signal.aborted, true);

  // Negative case: P/D/Y remain port-exclusive
  sitePorts.add({ source: 'TWITTER', port: 18051 });
  assert.throws(() => sitePorts.add({ source: 'Y', port: 18051 }), /conflict|occupied/);

  // Negative case: same site cannot assign two different ports with the same exit IP
  sitePorts.add({ source: 'G', port: 8002 });
  sitePorts.add({ source: 'G', port: 8003 });
  assert.equal(pendingReady.get(8002).ready('11.22.33.44'), true);
  assert.equal(pendingReady.get(8003).ready('11.22.33.44'), false);
});

test('Ruling 3: startup probes non-default ports concurrently, retries failed ports on fixed period in background without blocking others', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const db = makeDb(t);
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, 1)').run('G', 8000);
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, 1)').run('R34', 8000);
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, 1)').run('TWITTER', 8001);

  const startedPorts = [];
  let attempts8000 = 0;
  const gate8001 = Promise.withResolvers();
  const sitePorts = createSitePorts({
    db,
    pool: createPortPool(),
    wake() {},
    retryIntervalMs: 60_000,
    launch: async ({ port, signal, ready }) => {
      startedPorts.push(port);
      if (port === 8000) {
        attempts8000 += 1;
        if (attempts8000 <= 3) throw new Error('proxy_down');
        ready('55.66.77.88');
        await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
        return;
      }
      await gate8001.promise;
      ready('55.66.77.89');
      await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
    },
  });

  const ac = new AbortController();
  t.after(() => ac.abort());

  // restore() returns synchronously and starts unique non-default ports concurrently
  assert.equal(sitePorts.restore(ac.signal), undefined);
  assert.deepEqual([...startedPorts].sort((a, b) => a - b), [8000, 8001], 'deduped concurrent startup probes');
  assert.equal(sitePorts.capacity('G'), 1, 'default G 7897 is immediately usable while 8000 fails');

  // 8001 finishes independently even though 8000 failed
  gate8001.resolve();
  await flushMicrotasks();
  assert.equal(sitePorts.status(8001), 'ready');
  assert.equal(sitePorts.status(8000), 'failed');
  assert.equal(attempts8000, 1);

  // Fixed-period retries: 60s, 60s, 60s (NOT exponential 60s -> 120s -> 240s!)
  await advanceTimers(t.mock.timers, 60_000);
  assert.equal(attempts8000, 2, '1st retry after 60s');
  assert.equal(sitePorts.status(8000), 'failed');

  await advanceTimers(t.mock.timers, 60_000);
  assert.equal(attempts8000, 3, '2nd retry after another fixed 60s (not 120s)');
  assert.equal(sitePorts.status(8000), 'failed');

  await advanceTimers(t.mock.timers, 60_000);
  assert.equal(attempts8000, 4, '3rd retry after another fixed 60s recovers port 8000');
  assert.equal(sitePorts.status(8000), 'ready');
  assert.equal(sitePorts.exit(8000)?.ip, '55.66.77.88');
  assert.equal(sitePorts.capacity('G'), 2);
  assert.equal(sitePorts.capacity('R34'), 2);
});

test('Ruling 4 & 5 (#94/#95): exit IP is persisted by node and reused across restarts and port rebindings without re-probing', async (t) => {
  const { createNodeExitStore } = await import('../../../src/server/platform/node-exit-store.js');
  const db = makeDb(t);
  let now = 1_700_000_000_000;

  // --- Boot 1: cold start probes unrecorded nodes and persists by nodeRef ---
  const store1 = createNodeExitStore({ db, clock: () => now });
  const pool1 = createPortPool({ candidates: () => [7911, 7912] });
  const boot1Probes = [];
  const observer1 = createPortObserver({
    repository: createCrawlRepository(db),
    pool: pool1,
    candidates: [7911, 7912],
    clock: () => now,
    runStart: now,
    nodeExitStore: store1,
    readNode: async (port) => (port === 7911 ? 'node-alpha' : 'node-beta'),
    probe: async (_url, { egress }) => {
      boot1Probes.push(egress.port);
      return { ok: true, status: 200, body: egress.port === 7911 ? '1.1.1.1' : '2.2.2.2' };
    },
  });

  const r1 = await observer1.observeExits();
  assert.deepEqual(r1, [
    { port: 7911, registered: true, ip: '1.1.1.1' },
    { port: 7912, registered: true, ip: '2.2.2.2' },
  ]);
  assert.deepEqual(boot1Probes.sort(), [7911, 7912]);

  // --- Boot 2 (restart, 24 hours later): nodes swapped across ports + 1 new unrecorded node ---
  now += 24 * 60 * 60 * 1000;
  const store2 = createNodeExitStore({ db, clock: () => now });
  const pool2 = createPortPool({ candidates: () => [7911, 7912, 7913] });
  const boot2Probes = [];
  const nodeMapBoot2 = new Map([
    [7911, 'node-beta'],  // moved from 7912 -> 7911
    [7912, 'node-alpha'], // moved from 7911 -> 7912
    [7913, 'node-gamma'], // brand new unrecorded node
  ]);
  const observer2 = createPortObserver({
    repository: createCrawlRepository(db),
    pool: pool2,
    candidates: [7911, 7912, 7913],
    clock: () => now,
    runStart: now,
    nodeExitStore: store2,
    readNode: async (port) => nodeMapBoot2.get(port) ?? null,
    probe: async (_url, { egress }) => {
      boot2Probes.push(egress.port);
      return { ok: true, status: 200, body: '3.3.3.3' };
    },
  });

  const r2 = await observer2.observeExits();
  assert.deepEqual(r2, [
    { port: 7911, registered: true, ip: '2.2.2.2' },
    { port: 7912, registered: true, ip: '1.1.1.1' },
    { port: 7913, registered: true, ip: '3.3.3.3' },
  ]);
  assert.deepEqual(boot2Probes, [7913], 'only the unrecorded node-gamma should be probed after restart');

  // Negative case: two Pixiv ports pointing to the same recorded node still report conflict
  nodeMapBoot2.set(7912, 'node-beta');
  const conflictRun = await observer2.observeExits();
  assert.equal(conflictRun.find((x) => x.port === 7911).registered, true);
  assert.equal(conflictRun.find((x) => x.port === 7912).registered, false);
  assert.equal(conflictRun.find((x) => x.port === 7912).conflictWith, 7911);
  assert.deepEqual(boot2Probes, [7913], 'conflict detection uses recorded node IP without re-probing');

  // Negative case: forced check failure invalidates persisted node IP so subsequent observation re-probes
  let failOnce = true;
  const observer3 = createPortObserver({
    repository: createCrawlRepository(db),
    pool: createPortPool({ candidates: () => [7911] }),
    candidates: [7911],
    clock: () => now,
    runStart: now,
    nodeExitStore: createNodeExitStore({ db, clock: () => now }),
    readNode: async () => 'node-beta',
    probe: async () => {
      if (failOnce) {
        failOnce = false;
        return { ok: false, errorKind: 'timeout', status: 0, body: '' };
      }
      return { ok: true, status: 200, body: '9.9.9.9' };
    },
  });
  assert.equal((await observer3.observeExits(7911))[0].registered, false);
  assert.equal(store2.get('node-beta'), '2.2.2.2'); // separate store cache still had old entry until invalidated
  const refreshed = await observer3.observeExits();
  assert.deepEqual(refreshed, [{ port: 7911, registered: true, ip: '9.9.9.9' }]);
});

test('Ruling 4 & 5 (#94/#95): site-node and pixiv-node-probe reuse persisted node IP across ports and Clash listener proxy mapping', async (t) => {
  const { createNodeExitStore } = await import('../../../src/server/platform/node-exit-store.js');
  const db = makeDb(t);
  const store = createNodeExitStore({ db });

  // Verify Clash node reader resolves non-PX listener proxy mapping (e.g. G 8000 -> proxy: G-8000 -> leaf)
  const controller = http.createServer((req, res) => {
    if (req.url === '/proxies/G-8000') {
      return res.end(JSON.stringify({ name: 'G-8000', type: 'Selector', now: 'Tokyo-01', all: ['Tokyo-01'] }));
    }
    if (req.url === '/proxies/Tokyo-01') {
      return res.end(JSON.stringify({ name: 'Tokyo-01', type: 'Shadowsocks' }));
    }
    res.writeHead(404).end();
  });
  const controllerPort = await listenFree(controller);
  t.after(() => controller.close());
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-node-reuse-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const runtimeFile = path.join(dir, 'clash-verge.yaml');
  fs.writeFileSync(runtimeFile, [
    `external-controller: 127.0.0.1:${controllerPort}`,
    'listeners:',
    '- listen: 127.0.0.1',
    '  name: g-8000',
    '  port: 8000',
    '  proxy: G-8000',
    '  type: mixed',
    '',
  ].join('\n'));

  const readNode = createClashNodeReader({ runtimeFile });
  const resolved = await readNode(8000);
  assert.equal(resolved, nodeAlias('Tokyo-01'));

  // 1) pixiv-node-probe records Tokyo-01's IP once, then a second instance (restart) skips echoUrl
  const echoCalls = [];
  const groups = new Map([[7912, { type: 'Selector', all: ['Tokyo-01', 'other'], now: 'Tokyo-01' }]]);
  const mockController = { groups: async () => structuredClone(groups) };
  for (let boot = 0; boot < 2; boot += 1) {
    const prefer = createPixivPreference('https://pixiv.example', {
      nodeExitStore: createNodeExitStore({ db }),
      runtimeOf: async () => ({ controller: mockController }),
      runKernel: async () => [],
    });
    const plan = await prefer({
      reservedIp: '1.1.1.1',
      echoUrl: 'https://echo.invalid',
      verify: async () => true,
      probe: async (url) => {
        if (url === 'https://echo.invalid') echoCalls.push(boot);
        return { ok: true, status: 200, headers: {}, body: url === 'https://echo.invalid' ? '88.77.66.55' : 'ok' };
      },
    });
    assert.equal(plan.get(7912)?.ip, '88.77.66.55');
  }
  assert.deepEqual(echoCalls, [0], 'second boot pixiv preference reuses persisted node IP without echoUrl');

  // 2) site-node for G 8000 resolves Tokyo-01 -> directly reuses 88.77.66.55 with ZERO network probes!
  let siteProbeCalls = 0;
  const launch = createSiteLauncher({
    origin: () => 'https://gelbooru.com',
    echoUrl: 'https://echo.invalid',
    ensureListener: async () => true,
    readNode,
    nodeExitStore: store,
    probe: async () => {
      siteProbeCalls += 1;
      return { ok: true, status: 200, headers: {}, body: '88.77.66.55' };
    },
  });
  const ac = new AbortController();
  let receivedIp = null;
  await launch({
    source: 'G',
    port: 8000,
    signal: ac.signal,
    reserved: () => [7897],
    occupied: () => false,
    ready(ip) {
      receivedIp = ip;
      ac.abort();
      return true;
    },
  });
  assert.equal(receivedIp, '88.77.66.55');
  assert.equal(siteProbeCalls, 0, 'G 8000 reuses already-recorded Tokyo-01 IP with zero HTTP probes');

  // 3) Unrecorded node on port 8001 probes echoUrl once (without needing /favicon.ico) and persists for next boot
  let probes8001 = 0;
  const launchUnrecorded = createSiteLauncher({
    origin: () => 'https://gelbooru.com',
    echoUrl: 'https://echo.invalid',
    ensureListener: async () => true,
    readNode: async () => 'node-delta',
    nodeExitStore: store,
    probe: async (url) => {
      assert.equal(url, 'https://echo.invalid', 'ensureListener path only probes echoUrl');
      probes8001 += 1;
      return { ok: true, status: 200, headers: {}, body: '66.55.44.33' };
    },
  });
  for (let boot = 0; boot < 2; boot += 1) {
    const stop = new AbortController();
    let gotIp = null;
    await launchUnrecorded({
      source: 'G',
      port: 8001,
      signal: stop.signal,
      reserved: () => [7897],
      occupied: () => false,
      ready(ip) {
        gotIp = ip;
        stop.abort();
        return true;
      },
    });
    assert.equal(gotIp, '66.55.44.33');
  }
  assert.equal(probes8001, 1, 'unrecorded node probes once then reuses persisted IP on subsequent boot');
});
