// 从 clash-listener-sync.test.mjs 拆出以满足 20 KB 上限：负例降级、在途合并、recoverPort 与 site-ports 恢复契约。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createSiteLauncher } from '../../../src/server/platform/site-node.js';
import { extractConfiguredPorts } from '../../../src/server/platform/clash-listeners-yaml.js';
import { createClashListenerSync } from '../../../src/server/platform/clash-listener-sync.js';

async function listenServer(t, server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return server.address().port;
}

async function freeLoopbackPort() {
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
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

test('clash-sync 负例安全降级：Clash 不可达、HTTP 错误、配置缺失或非回环地址均不抛异常不阻断业务', async t => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('Y', 18401, 1);

  const warnings = [];
  const logWarn = (...args) => warnings.push(args.join(' '));

  const closedPort = await freeLoopbackPort();
  const { file: unreachableFile } = await makeTempRuntimeFile(t, baseClashYaml(`127.0.0.1:${closedPort}`, 'do-not-leak-secret'));
  const unreachableSync = createClashListenerSync({
    db,
    runtimeFile: unreachableFile,
    isPortListening: async () => false,
    warn: logWarn,
  });
  const res1 = await unreachableSync.sync();
  assert.equal(res1.ok, false);
  assert.equal(res1.synced, false);
  assert.ok(warnings.every(line => !line.includes('do-not-leak-secret')), '日志不得泄露 Clash secret');

  const errMock = createMockClashController(t, { status: 500 });
  const errAddr = await errMock.start();
  const { file: errFile } = await makeTempRuntimeFile(t, baseClashYaml(errAddr, 'secret-500'));
  const errSync = createClashListenerSync({
    db,
    runtimeFile: errFile,
    isPortListening: async () => false,
    warn: logWarn,
  });
  const res2 = await errSync.sync();
  assert.equal(res2.ok, false);
  assert.equal(res2.synced, false);
  assert.equal(errMock.requests.length, 1);

  const missingSync = createClashListenerSync({
    db,
    runtimeFile: path.join(tmpdir(), 'non-existent-r275-clash-verge.yaml'),
    isPortListening: async () => false,
    warn: logWarn,
  });
  const res3 = await missingSync.sync();
  assert.equal(res3.ok, false);
  assert.equal(res3.synced, false);

  const { file: remoteFile } = await makeTempRuntimeFile(t, baseClashYaml('192.168.1.10:9097'));
  const remoteSync = createClashListenerSync({
    db,
    runtimeFile: remoteFile,
    isPortListening: async () => false,
    warn: logWarn,
  });
  const res4 = await remoteSync.sync();
  assert.equal(res4.ok, false);
  assert.equal(res4.synced, false);

  let pendingDownSync = Promise.resolve();
  const sitePorts = createSitePorts({
    db,
    wake() {},
    launch: async () => {},
    syncListeners: signal => {
      pendingDownSync = unreachableSync.sync({ signal });
      return pendingDownSync;
    },
  });
  assert.deepEqual(sitePorts.add({ source: 'Y', port: 18402 }), { source: 'Y', port: 18402 });
  await Promise.resolve();
  await pendingDownSync;
  assert.ok(sitePorts.list('Y').includes(18402));
});

test('clash-sync 在途并发合并与 site-node 复用主 Clash 监听不重复拉起内核', async t => {
  const firstGate = Promise.withResolvers();
  let callIndex = 0;
  const mock = createMockClashController(t, {
    async onReload() {
      callIndex += 1;
      if (callIndex === 1) await firstGate.promise;
      return 204;
    },
  });
  const controllerAddress = await mock.start();
  const { file } = await makeTempRuntimeFile(t, baseClashYaml(controllerAddress));

  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('Y', 18501, 1);

  const activePorts = new Set();
  const syncer = createClashListenerSync({
    db,
    runtimeFile: file,
    isPortListening: async port => activePorts.has(port),
  });

  const p1 = syncer.sync();
  while (mock.requests.length === 0) await new Promise(resolve => setTimeout(resolve, 5));

  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('Y', 18502, 1);
  const p2 = syncer.sync();
  assert.equal(p1, p2, '在途期间的并发触发应复用同一 promise 并在结束后补跑一轮');
  assert.equal(mock.requests.length, 1);

  firstGate.resolve();
  await p1;
  assert.equal(mock.requests.length, 2);
  const finalPorts = extractConfiguredPorts(mock.requests[1].body.payload);
  assert.ok(finalPorts.has(18501) && finalPorts.has(18502));

  activePorts.add(18501);
  let kernelCalled = false;
  const launch = createSiteLauncher({
    origin: () => 'https://yande.re',
    echoUrl: 'https://echo.example',
    ensureListener: (port, signal) => syncer.ensurePort(port, signal),
    kernel: async () => { kernelCalled = true; },
    probe: async url => ({ ok: true, status: 200, headers: {}, body: url.includes('echo') ? '9.9.9.9' : 'ok' }),
  });
  const stop = new AbortController();
  let observedIp = null;
  await launch({
    source: 'Y',
    port: 18501,
    signal: stop.signal,
    reserved: () => [],
    occupied: () => false,
    ready(ip) { observedIp = ip; stop.abort(); return true; },
  });
  assert.equal(kernelCalled, false, '主 Clash 已开放监听时不得再拉起冲突的隔离内核');
  assert.equal(observedIp, '9.9.9.9');
});

test('clash-sync recoverPort：已监听不重载，掉线时触发一次重载并受冷却节流', async t => {
  const mock = createMockClashController(t);
  const controllerAddress = await mock.start();
  const { file } = await makeTempRuntimeFile(t, baseClashYaml(controllerAddress, 'secret-recover'));

  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('BILIBILI', 18601, 1);

  let clock = 10000;
  const activePorts = new Set([18601]);
  const syncer = createClashListenerSync({
    db,
    runtimeFile: file,
    isPortListening: async port => activePorts.has(port),
    recoverCooldownMs: 30_000,
    now: () => clock,
  });

  assert.equal(await syncer.recoverPort(18601), false);
  assert.equal(mock.requests.length, 0);

  activePorts.delete(18601);
  await syncer.recoverPort(18601);
  assert.equal(mock.requests.length, 1);

  clock += 10_000;
  assert.equal(await syncer.recoverPort(18601), false);
  assert.equal(mock.requests.length, 1);

  clock += 25_000;
  await syncer.recoverPort(18601);
  assert.equal(mock.requests.length, 2);
});

test('site-ports restore 等待同步（失败重试一次），network_error 仅对非零端口触发 recoverListener', async t => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('BILIBILI', 0, 1);
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('BILIBILI', 18602, 1);

  const events = [];
  const recovered = [];
  let syncCalls = 0;
  const sites = createSitePorts({
    db,
    wake: () => {},
    syncListeners: async () => {
      syncCalls += 1;
      events.push(`sync-${syncCalls}`);
      return syncCalls === 1 ? { ok: false, reason: 'reload_failed' } : { ok: true, synced: true, added: [18602] };
    },
    recoverListener: async port => { recovered.push(port); return true; },
    launch: async ({ port, ready }) => {
      events.push(`launch-${port}`);
      ready('1.2.3.4');
    },
  });

  const stop = new AbortController();
  t.after(() => stop.abort());
  sites.restore(stop.signal);
  while (!events.includes('launch-18602')) await new Promise(resolve => setTimeout(resolve, 20));
  assert.deepEqual(events, ['sync-1', 'sync-2', 'launch-18602']);

  await sites.run('BILIBILI', async () => ({ ok: false, outcome: 'network_error', status: 0 }), { onlyPort: 0 });
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.deepEqual(recovered, []);

  await sites.run('BILIBILI', async () => ({ ok: false, outcome: 'network_error', status: 0 }), { onlyPort: 18602 });
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.deepEqual(recovered, [18602]);
});
