import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listenFree } from '../_listen.js';
import { createClashNodeReader } from '../../../src/server/platform/clash-node.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { createPixivPreference } from '../../../src/server/platform/pixiv-node-probe.js';
import { createNodeExitStore } from '../../../src/server/platform/node-exit-store.js';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';

test('239 an interrupted listener read is retried without changing the selector', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'r275-controller-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const runtimeFile = join(dir, 'runtime.yaml');
  const requests = [];
  const server = createServer((req, res) => {
    requests.push([req.method, req.url]);
    if (requests.length === 1) return req.socket.destroy();
    const data = req.url === '/proxies/PX-7911'
      ? { name: 'PX-7911', type: 'Selector', now: 'leaf', all: ['leaf'] }
      : { name: 'leaf', type: 'Shadowsocks' };
    res.end(JSON.stringify(data));
  });
  const port = await listenFree(server);
  t.after(() => server.close());
  await writeFile(runtimeFile, 'external-controller: 127.0.0.1:' + port + '\n');
  const read = createClashNodeReader({ runtimeFile });
  assert.ok(await read(7911));
  assert.deepEqual(requests, [
    ['GET', '/proxies/PX-7911'], ['GET', '/proxies/PX-7911'], ['GET', '/proxies/leaf'],
  ]);
});

test('Pixiv manual qualification during another exit probe is not revoked by a stale retry', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const stop = new AbortController();
  t.after(() => stop.abort());
  const started = Promise.withResolvers();
  const exit = Promise.withResolvers();
  const calls = [];
  let recovered = false;
  const auth = createAuthorization({
    candidates: () => [7911, 7912],
    login: { portCredentials: port => ({ accountUid: String(port), cookies: 'test' }) },
    ports: { qualifyPort: async ({ port }) => {
      calls.push(port);
      return { qualified: recovered, probe: recovered ? 'ok' : 'connection' };
    } },
  });
  await auth.prepareStartupPorts(async (targets, signal, hooks) => {
    if (!targets) {
      hooks.onLineFault(7911);
      return [{ port: 7911, registered: false }, { port: 7912, registered: true }];
    }
    started.resolve();
    return exit.promise;
  }, stop.signal);
  t.mock.timers.tick(15_000);
  await started.promise;
  recovered = true;
  await auth.qualifyPixivPorts(7912);
  exit.resolve([{ port: 7911, registered: true }]);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, [7911, 7912, 7912, 7911]);
});

test('Pixiv reserves a constrained listener’s only public exit and excludes the fixed IP', async () => {
  const groups = new Map([
    [7912, { type: 'Selector', now: 'GCP Tokyo', all: ['GCP Tokyo', 'other', 'fixed'] }],
    [7913, { type: 'Selector', now: 'GCP Tokyo', all: ['GCP Tokyo', 'fixed'] }],
    [7914, { type: 'Selector', now: 'other', all: ['other', 'third'] }],
    [7915, { type: 'Selector', now: 'fixed', all: ['fixed'] }],
  ]);
  const controller = {
    groups: async () => structuredClone(groups),
    select: async (port, name) => { groups.get(port).now = name; },
  };
  const prefer = createPixivPreference('https://pixiv.invalid', {
    runtimeOf: async () => ({ controller }),
    runKernel: async () => [{ name: 'third', ip: '4.4.4.4', delay: 500 }],
  });
  const exits = { 'GCP Tokyo': '8.8.8.8', other: '9.9.9.9', fixed: '1.1.1.1', third: '4.4.4.4' };
  const plan = await prefer({
    targets: [...groups.keys()], reservedIp: exits.fixed, echoUrl: 'echo',
    probe: async (url, { egress }) => ({
      ok: true, status: 200, headers: {},
      body: url === 'echo' ? exits[groups.get(egress.port).now] : 'ok',
    }),
    verify: async (port, item) => exits[groups.get(port).now] === item.ip,
  });
  assert.deepEqual([...plan.values()].map(item => item.ip), [exits.other, exits['GCP Tokyo'], exits.third]);
  assert.equal(plan.has(7915), false);
});

test('Pixiv rechecks conflicting cached exits, preserves real conflicts and requires qualification', async t => {
  const { repository } = setupCrawl(t);
  const pool = createPortPool();
  const nodeExitStore = createNodeExitStore();
  const candidates = [7911, 7912, 7913];
  for (const port of candidates) nodeExitStore.save(String(port), '8.8.8.8');
  const live = new Map([[7911, '8.8.8.8'], [7912, '8.8.8.8'], [7913, '9.9.9.9']]);
  const observer = createPortObserver({
    repository, pool, candidates, nodeExitStore,
    readNode: async port => String(port),
    probe: async (_, { egress }) => ({ ok: true, status: 200, body: live.get(egress.port) }),
  });
  const first = await observer.observeExits();
  assert.equal(first[1].conflictWith, 7911);
  assert.equal(first[2].registered, true);
  live.set(7911, '1.1.1.1');
  const recovered = await observer.observeExits();
  assert.deepEqual(recovered.map(row => row.ip), [...live.values()]);
  assert.ok(recovered.every(row => row.registered));
  assert.equal(pool.hasQualifiedPort('acct'), false);
  assert.equal(observer.portsView().pixiv[1].nodeStale, false);
});
