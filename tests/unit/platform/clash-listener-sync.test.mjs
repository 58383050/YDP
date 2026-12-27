import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { createGalleryAccounts } from '../../../src/server/platform/accounts/gallery-accounts.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import {
  extractConfiguredPorts,
  findMissingListenerEntries,
  mergeListenersConfig,
} from '../../../src/server/platform/clash-listeners-yaml.js';
import { createClashListenerSync } from '../../../src/server/platform/clash-listener-sync.js';

async function listenServer(t, server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return server.address().port;
}

async function makeTempRuntimeFile(t, content) {
  const dir = await mkdtemp(path.join(tmpdir(), 'r275-clash-sync-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'clash-verge.yaml');
  await writeFile(file, content, 'utf8');
  return { dir, file };
}

function createMockClashController(t, { status = 204, delayMs = 0, onReload } = {}) {
  const requests = [];
  const server = http.createServer(async (req, res) => {
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) body += chunk;
    const entry = {
      method: req.method,
      url: req.url,
      authorization: req.headers.authorization ?? null,
      contentType: req.headers['content-type'] ?? null,
      body: body ? JSON.parse(body) : null,
    };
    requests.push(entry);
    if (delayMs > 0) await new Promise(resolve => setTimeout(resolve, delayMs));
    const replyStatus = onReload ? await onReload(entry) : status;
    res.statusCode = replyStatus;
    res.end(replyStatus === 204 ? '' : JSON.stringify({ message: `status-${replyStatus}` }));
  });
  return {
    requests,
    async start() {
      const port = await listenServer(t, server);
      return `127.0.0.1:${port}`;
    },
  };
}

function baseClashYaml(controllerAddress, secret = 'top-secret-token') {
  return [
    'mode: rule',
    'mixed-port: 7897',
    `external-controller: ${controllerAddress}`,
    `secret: "${secret}"`,
    'listeners:',
    '- listen: 127.0.0.1',
    '  name: yande-8377',
    '  port: 8377',
    '  proxy: YANDE-8377',
    '  type: mixed',
    '  udp: true',
    '- listen: 127.0.0.1',
    '  name: px-7912',
    '  port: 7912',
    '  proxy: PX-7912',
    '  type: mixed',
    '  udp: false',
    'proxy-groups:',
    '- name: PX-7912',
    '  type: select',
    '- exclude-filter: test',
    '  name: PX-18066',
    '  type: select',
    '- name: D-7907',
    '  type: select',
    'rules:',
    '- MATCH,DIRECT',
    '',
  ].join('\n');
}

test('clash-sync 缺失端口识别：覆盖顶层端口、Clash Verge 块式 listeners、JSON 与 proxy-group 匹配', () => {
  const yaml = baseClashYaml('127.0.0.1:9097');
  const configured = extractConfiguredPorts(yaml);
  assert.deepEqual([...configured].sort((a, b) => a - b), [7897, 7912, 8377]);

  const missing = findMissingListenerEntries(yaml, [
    { source: 'BILIBILI', port: 0 },
    { source: 'G', port: 7897 },
    { source: 'Y', port: 8377 },
    { source: 'P', port: 18066 },
    { source: 'Y', port: 18378 },
    { source: 'TWITTER', port: 18378 },
    { source: 'D', port: -1 },
    { source: 'D', port: 70000 },
  ]);
  assert.deepEqual(missing, [
    { listen: '127.0.0.1', name: 'r275-p-18066', port: 18066, proxy: 'PX-18066', type: 'mixed', udp: false },
    { listen: '127.0.0.1', name: 'r275-y-18378', port: 18378, type: 'mixed', udp: false },
  ]);

  const jsonConfig = JSON.stringify({
    'mixed-port': 7897,
    'socks-port': 7891,
    listeners: [{ name: 'a', type: 'mixed', listen: '127.0.0.1', port: 8377 }],
  });
  assert.deepEqual([...extractConfiguredPorts(jsonConfig)].sort((a, b) => a - b), [7891, 7897, 8377]);
});

test('clash-sync listeners 合并：支持块式、空数组、缺省块与 JSON 并保留既有配置', () => {
  const added = [
    { listen: '127.0.0.1', name: 'r275-y-18378', port: 18378, type: 'mixed', udp: false },
  ];

  // 1) Clash Verge block listeners (CRLF preserved)
  const crlf = baseClashYaml('127.0.0.1:9097').replace(/\n/g, '\r\n');
  const mergedBlock = mergeListenersConfig(crlf, added);
  assert.ok(mergedBlock.includes('\r\n- listen: 127.0.0.1\r\n  name: r275-y-18378\r\n  port: 18378\r\n'));
  assert.ok(mergedBlock.includes('rules:\r\n- MATCH,DIRECT'));
  assert.ok(extractConfiguredPorts(mergedBlock).has(18378));
  assert.ok(extractConfiguredPorts(mergedBlock).has(8377));

  // 2) Empty inline array listeners: []
  const emptyInline = 'mixed-port: 7897\nlisteners: []\nrules:\n- MATCH,DIRECT\n';
  const mergedEmpty = mergeListenersConfig(emptyInline, added);
  assert.ok(extractConfiguredPorts(mergedEmpty).has(18378));
  assert.ok(mergedEmpty.includes('rules:\n- MATCH,DIRECT'));

  // 3) No listeners key at all
  const noListeners = 'mixed-port: 7897\nrules:\n- MATCH,DIRECT';
  const mergedAppended = mergeListenersConfig(noListeners, added);
  assert.ok(extractConfiguredPorts(mergedAppended).has(18378));
  assert.ok(mergedAppended.includes('mixed-port: 7897'));

  // 4) JSON config
  const jsonText = JSON.stringify({ 'mixed-port': 7897, listeners: [{ name: 'x', type: 'mixed', port: 8377 }] });
  const mergedJson = JSON.parse(mergeListenersConfig(jsonText, added));
  assert.deepEqual(mergedJson.listeners.map(item => item.port), [8377, 18378]);
});

test('clash-sync 热重载与幂等：仅对缺失监听发起 PUT /configs?force=true，已监听口不重复重载且追加不丢旧口', async t => {
  const mock = createMockClashController(t);
  const controllerAddress = await mock.start();
  const { file } = await makeTempRuntimeFile(t, baseClashYaml(controllerAddress, 'secret-xyz'));

  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());

  // Already configured (8377), disabled (18099), direct (0), and missing (18101)
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('Y', 8377, 1);
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('Y', 18099, 0);
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('BILIBILI', 0, 1);
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('Y', 18101, 1);

  const activePorts = new Set();
  const syncer = createClashListenerSync({
    db,
    runtimeFile: file,
    isPortListening: async port => activePorts.has(port),
  });

  // First sync: 18101 is missing -> reloads Clash
  const first = await syncer.sync();
  assert.equal(first.ok, true);
  assert.equal(first.synced, true);
  assert.deepEqual(first.added, [18101]);
  assert.equal(mock.requests.length, 1);
  assert.equal(mock.requests[0].method, 'PUT');
  assert.equal(mock.requests[0].url, '/configs?force=true');
  assert.equal(mock.requests[0].authorization, 'Bearer secret-xyz');
  assert.ok(extractConfiguredPorts(mock.requests[0].body.payload).has(18101));
  assert.ok(!extractConfiguredPorts(mock.requests[0].body.payload).has(18099));

  // Simulate Clash now listening on 18101 -> second sync is an idempotent no-op
  activePorts.add(18101);
  const second = await syncer.sync();
  assert.equal(second.ok, true);
  assert.equal(second.synced, false);
  assert.equal(mock.requests.length, 1);

  // Add a second port 18102 -> payload MUST include BOTH 18101 and 18102 so 18101 is preserved
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('P', 18066, 1);
  const third = await syncer.sync();
  assert.equal(third.ok, true);
  assert.equal(third.synced, true);
  assert.equal(mock.requests.length, 2);
  const reloadedPorts = extractConfiguredPorts(mock.requests[1].body.payload);
  assert.ok(reloadedPorts.has(18101));
  assert.ok(reloadedPorts.has(18066));
  assert.ok(mock.requests[1].body.payload.includes('proxy: PX-18066'));
});

test('clash-sync 启动同步与重启持久生效：sitePorts.restore 非阻塞触发，重启后缺失口自动补齐', async t => {
  const mock = createMockClashController(t);
  const controllerAddress = await mock.start();
  const { file } = await makeTempRuntimeFile(t, baseClashYaml(controllerAddress));

  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('Y', 18201, 1);
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('TWITTER', 18202, 1);

  const activePorts = new Set();
  const makeRuntime = () => {
    const syncer = createClashListenerSync({
      db,
      runtimeFile: file,
      isPortListening: async port => activePorts.has(port),
    });
    let pendingSync = Promise.resolve();
    const ports = createSitePorts({
      db,
      wake() {},
      launch: async ({ ready }) => { ready('8.8.8.8'); },
      syncListeners: signal => {
        pendingSync = syncer.sync({ signal });
        return pendingSync;
      },
    });
    return { waitSync: async () => { await Promise.resolve(); await pendingSync; }, ports };
  };

  // Boot 1
  const boot1 = makeRuntime();
  const ac1 = new AbortController();
  t.after(() => ac1.abort());
  const restoreReturn = boot1.ports.restore(ac1.signal);
  assert.equal(restoreReturn, undefined, 'restore 必须同步返回，不阻塞主线程启动');
  await boot1.waitSync();
  assert.equal(mock.requests.length, 1);
  const boot1Ports = extractConfiguredPorts(mock.requests[0].body.payload);
  assert.ok(boot1Ports.has(18201) && boot1Ports.has(18202));

  // Simulate app close + Clash restart (in-memory listeners lost) + app reboot 2
  ac1.abort();
  activePorts.clear();
  const boot2 = makeRuntime();
  const ac2 = new AbortController();
  t.after(() => ac2.abort());
  boot2.ports.restore(ac2.signal);
  await boot2.waitSync();
  assert.equal(mock.requests.length, 2);
  const boot2Ports = extractConfiguredPorts(mock.requests[1].body.payload);
  assert.ok(boot2Ports.has(18201) && boot2Ports.has(18202));
});

test('clash-sync 卡片新建/启用端口同步：POST /api/platform/site-ports 与 PUT create:true 立即异步触发且并发合并', async t => {
  const mock = createMockClashController(t, { delayMs: 25 });
  const controllerAddress = await mock.start();
  const { file } = await makeTempRuntimeFile(t, baseClashYaml(controllerAddress));

  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  createPriorityResolver(db).registerGalleryBoorus();
  const gallery = createGalleryAccounts(db, 'fixture', async () => 'valid');
  gallery.save({ platform: 'G', accountUid: '42', credential: 'fixture-key' });

  const syncer = createClashListenerSync({
    db,
    runtimeFile: file,
    isPortListening: async () => false,
  });
  let pendingSync = Promise.resolve();
  const sitePorts = createSitePorts({
    db,
    wake() {},
    launch: async ({ ready }) => { ready('8.8.4.4'); },
    syncListeners: signal => {
      pendingSync = syncer.sync({ signal });
      return pendingSync;
    },
  });
  const routes = createPlatformRoutes({
    sitePorts,
    galleryAccounts: gallery,
    login: { savedAccountUid: () => null, readPortAccount: () => null },
  });
  const postSitePort = routes.find(r => r.method === 'POST' && r.path === '/api/platform/site-ports');
  const putPortAccount = routes.find(r => r.method === 'PUT' && r.path === '/api/platform/ports/:port/account');

  // Rapidly add two ports through both UI card entry points (must return synchronously!)
  const r1 = postSitePort.handler({ body: { source: 'Y', port: 18301 } });
  const r2 = putPortAccount.handler({
    res: { setHeader() {} },
    params: { port: '18302' },
    body: { platform: 'G', accountUid: '42', create: true },
  });
  assert.deepEqual(r1, { source: 'Y', port: 18301 });
  assert.deepEqual(r2, { bound: true });
  // Non-blocking: HTTP reload has not finished synchronously
  assert.ok(mock.requests.length <= 1);

  await Promise.resolve();
  await pendingSync;
  assert.ok(mock.requests.length >= 1 && mock.requests.length <= 2, '并发触发应合并而非重入竞争');
  const finalPayload = mock.requests.at(-1).body.payload;
  const finalPorts = extractConfiguredPorts(finalPayload);
  assert.ok(finalPorts.has(18301));
  assert.ok(finalPorts.has(18302));
});
