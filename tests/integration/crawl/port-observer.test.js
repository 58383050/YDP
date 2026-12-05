// seq 239 出口观测登记链集成（B04 M3）：真库＋真池＋真实本地监听——
// 候选口本地转发代理（undici ProxyAgent 对明文目标以绝对形态 GET 经代理转发，_fixture.js 同口径）
// ＋本地回显端点（[选择] §11 P8：生产 echoUrl＝公网回显端点，测试注入本地假回显）。
// 断言三类样本：①可验证且无冲突＝池 setExitMapping 唯一登记口＋verified=1 行；
// ②同一出口 IP 已被他口占用＝不登记＋冲突证据行（verified=0/conflictWith）；
// ③观测失败/回显不可解析＝不登记（exitKey null → 既有资格链判待确认）。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPortQualifier } from '../../../src/server/platform/port-qualification.js';
import { createClashNodeReader } from '../../../src/server/platform/clash-node.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { listenFree } from '../_listen.js';

// 本地回显端点：返回指定 IPv4 文本（bad=true 时返回不可解析内容）。
function startEcho(t, body) {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => {
    t.after(() => new Promise((r) => server.close(r)));
    resolve({ port: server.address().port, origin: `http://127.0.0.1:${server.address().port}` });
  }));
}

// 本地转发代理（ephemeral 端口监听；fault=true 时直接断开＝观测失败）。
// 不绑定候选口：真机 7911—7918 由本地代理客户端常驻占用（生产形态＝经本地代理线转发），
// 测试经 probe 注入把候选口映射到本假代理线；egress 形态与传输行为保持真实 HTTP。
function startProxy(t, { fault = false } = {}) {
  const server = http.createServer((req, res) => {
    if (fault) {
      res.destroy();
      return;
    }
    const target = new URL(req.url);
    const proxyReq = http.request(
      { host: target.hostname, port: target.port ?? 80, path: target.pathname + target.search, headers: { ...req.headers, host: target.host } },
      (pr) => {
        res.writeHead(pr.statusCode ?? 502, pr.headers);
        pr.pipe(res);
      },
    );
    proxyReq.on('error', () => {
      try {
        res.writeHead(502);
        res.end();
      } catch { /* 已销毁 */ }
    });
    req.pipe(proxyReq);
  });
  return new Promise((resolve, reject) => server.listen(0, '127.0.0.1', () => {
    t.after(() => new Promise((r) => server.close(r)));
    resolve({ port: server.address().port });
  }).on('error', reject));
}

// probe 注入：保持候选口 egress 形态，把出网映射到本地假代理线（真实 socket 转发）。
function mappedProbe(mapping) {
  return (url, opts = {}) =>
    httpGet(url, { ...opts, egress: { kind: 'port', port: mapping.get(opts.egress?.port) } });
}

function setupDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b04-m3-'));
  const db = openDatabase(path.join(dir, 'm3.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return createCrawlRepository(db);
}

const RUN_START = 1700000000000;

test('1098 a previously qualified port cannot be granted after account change discovers an exit conflict', async (t) => {
  const repository = setupDb(t);
  const pool = createPortPool();
  const shared = await startEcho(t, '8.8.8.8');
  const unique = await startEcho(t, '9.9.9.9');
  const third = await startEcho(t, '1.1.1.1');
  let secondExit = unique.origin;
  let thirdExit = third.origin;
  const connect = net.connect;
  t.mock.method(net, 'connect', (options, ...args) => connect([7911, 7912].includes(options?.port) && options.host === '127.0.0.1'
    ? { ...options, port: shared.port } : options, ...args));
  const observer = createPortObserver({
    repository, pool, candidates: [7911, 7912, 7913], runStart: RUN_START,
    probe: (_url, { egress }) => httpGet(new Map([[7911, shared.origin], [7912, secondExit], [7913, thirdExit]]).get(egress.port)),
  });
  const ports = createPortQualifier({
    pool, observeExit: observer.observeExits, verifySession: async () => ({ ok: true }),
    nodeRefs: () => new Map([[7911, 'a'], [7912, 'b']]),
  });
  assert.ok((await observer.observeExits()).every(result => result.registered));
  const input = { port: 7912, accountUid: 'before', cookies: 'sid=before' };
  assert.equal((await ports.qualifyPort(input)).qualified, true);
  secondExit = shared.origin;
  const verdict = await ports.qualifyPort({ ...input, accountUid: 'after', cookies: 'sid=after' }, true);
  assert.equal(repository.latestConflictPerPort()[0].port, 7912);
  const result = await pool.run({ kind: 'ajax', category: 'catalog', tier: 'background', accountUid: 'after' }, async () => ({ outcome: 'ok' }));
  assert.deepEqual([verdict.qualified, result.port, result.outcome], [false, null, 'no_eligible_port']);
  thirdExit = unique.origin;
  assert.deepEqual(await observer.observeExits(7913), [{ port: 7913, registered: true, ip: '9.9.9.9' }]);
  assert.equal(observer.portsView().pixiv.find((row) => row.port === 7912).exit, null);
});

test('239 current upstream node is recorded with the exit and used for qualification', async (t) => {
  const repository = setupDb(t);
  const pool = createPortPool();
  const listener = await startEcho(t, '8.8.8.8');
  const connect = net.connect;
  t.mock.method(net, 'connect', (options, ...args) => connect(options?.port === 7911 && options.host === '127.0.0.1'
    ? { ...options, port: listener.port } : options, ...args));
  let selected = 'test-node';
  const controllerCalls = [];
  const controller = http.createServer((req, res) => {
    controllerCalls.push([req.method, req.url, req.headers.authorization]);
    if (req.url === '/proxies/test-node') return res.end(JSON.stringify({ name: 'test-node', type: 'Shadowsocks' }));
    if (req.url !== '/proxies/PX-7911') return res.writeHead(404).end();
    res.end(JSON.stringify({ name: 'PX-7911', type: 'Selector', now: selected, all: ['test-node', 'DIRECT'] }));
  });
  const controllerPort = await listenFree(controller);
  t.after(() => controller.close());
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-clash-fixture-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const runtimeFile = path.join(dir, 'clash-verge.yaml');
  fs.writeFileSync(runtimeFile, JSON.stringify({ 'external-controller': `127.0.0.1:${controllerPort}`, secret: 'fixture-key' }));
  const observer = createPortObserver({
    repository, pool, candidates: [7911], readNode: createClashNodeReader({ runtimeFile }),
    isolationAccountUid: () => 'fixture',
    probe: () => httpGet(listener.origin),
  });
  const input = { port: 7911, accountUid: 'fixture', cookies: 'fixture-cookie' };
  const qualifier = createPortQualifier({
    pool, observeExit: observer.observeExits, verifySession: async () => ({ ok: true }),
    nodeRefs: () => observer.nodeRefs(),
  });
  await observer.observeExits();
  assert.match(repository.listPortObservations({ port: 7911 })[0].node_ref, /^node-[0-9a-f]{16}$/);
  assert.deepEqual(controllerCalls, ['PX-7911', 'test-node', 'PX-7911', 'test-node']
    .map((name) => ['GET', `/proxies/${name}`, 'Bearer fixture-key']));
  assert.equal((await qualifier.qualifyPort(input)).qualified, true);
  assert.notEqual(observer.portsView().pixiv[0].status, 'pending');
  fs.writeFileSync(runtimeFile, `external-controller: '127.0.0.1:${controllerPort}'\nsecret: fixture-key\n`);
  selected = 'DIRECT';
  assert.equal((await qualifier.qualifyPort(input, true)).qualified, false);
  assert.equal(observer.portsView().pixiv[0].status, 'pending');
  assert.equal(observer.portsView().pixiv[0].nodeStale, true);
  assert.deepEqual(controllerCalls.at(-1), ['GET', '/proxies/PX-7911', 'Bearer fixture-key']);
});

test('239 Clash node reader resolves nested groups to the same leaf alias', async (t) => {
  const leaf = 'same / 节点?';
  const selections = new Map([
    ['PX-7911', 'GROUP-A'], ['PX-7912', 'GROUP-B'],
    ['GROUP-A', leaf], ['GROUP-B', 'GROUP-A'], ['PX-7913', leaf],
  ]);
  const readNode = await startNodeReader(t, selections, leaf);
  const direct = await readNode(7913);
  assert.match(direct, /^node-[0-9a-f]{16}$/);
  assert.deepEqual(await Promise.all([readNode(7911), readNode(7912)]), [direct, direct]);
});

test('239 Clash node reader withholds evidence for cyclic, overdeep and missing selections', async (t) => {
  const leaf = 'leaf';
  const selections = new Map([
    ['PX-7911', 'cycle'], ['cycle', 'PX-7911'],
    ['PX-7912', 'deep-0'], ['PX-7913', 'missing'],
  ]);
  for (let index = 0; index < 40; index += 1) {
    selections.set(`deep-${index}`, index === 39 ? leaf : `deep-${index + 1}`);
  }
  const readNode = await startNodeReader(t, selections, leaf);
  assert.deepEqual(await Promise.all([7911, 7912, 7913].map(readNode)), [null, null, null]);
});

async function startNodeReader(t, selections, leaf) {
  const controller = http.createServer((req, res) => {
    const name = decodeURIComponent(req.url.slice('/proxies/'.length));
    if (name === leaf) return res.end(JSON.stringify({ name, type: 'Shadowsocks' }));
    const now = selections.get(name);
    if (now === undefined) return res.writeHead(404).end();
    res.end(JSON.stringify({ name, type: 'Selector', now, all: [now] }));
  });
  const port = await listenFree(controller);
  t.after(() => controller.close());
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-clash-chain-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const runtimeFile = path.join(dir, 'clash-verge.yaml');
  fs.writeFileSync(runtimeFile, `external-controller: 127.0.0.1:${port}\n`);
  return createClashNodeReader({ runtimeFile });
}

test('239 登记链①：可验证且无冲突＝setExitMapping 唯一登记口＋verified=1 行＋隔离 unique', async (t) => {
  const repository = setupDb(t);
  const pool = createPortPool();
  const echo = await startEcho(t, '8.8.8.8');
  const line = await startProxy(t);
  const observer = createPortObserver({
    repository,
    pool,
    echoUrl: echo.origin,
    isolationAccountUid: () => 'acct-1',
    candidates: [7911],
    runStart: RUN_START,
    probe: mappedProbe(new Map([[7911, line.port]])),
  });
  const results = await observer.observeExits();
  assert.deepEqual(results, [{ port: 7911, registered: true, ip: '8.8.8.8' }]);
  // 池唯一登记口：出口事实已登记（exitKey=IP）
  assert.equal(pool.exitSharedWithOtherAccount(7911, 'acct-1'), false, '已登记且无他口共享＝独立');
  // verified=1 行落表
  const verified = repository.latestVerifiedExitPerPort();
  assert.deepEqual(verified.map((r) => r.port), [7911]);
  assert.equal(verified[0].exit_ip, '8.8.8.8');
  // 视图：exit 事实＋隔离三态 unique
  const view = observer.portsView();
  assert.equal(view.pixiv[0].exit.ip, '8.8.8.8');
  assert.equal(view.pixiv[0].isolation, 'unique');
  assert.equal(view.pixiv[0].status, 'pending', '有公网出口但无节点证据，端口待确认');
  assert.equal(observer.portsView({ now: Date.now() + 600_000 }).pixiv[0].status, 'pending');
});

test('239 登记链②：同一出口 IP 已被他口占用＝不登记＋冲突证据行（verified=0/conflictWith）', async (t) => {
  const repository = setupDb(t);
  const pool = createPortPool();
  const echo = await startEcho(t, '9.9.9.9'); // 两口同一回显＝同一出口 IP
  const line1 = await startProxy(t);
  const line2 = await startProxy(t);
  const observer = createPortObserver({
    repository,
    pool,
    echoUrl: echo.origin,
    isolationAccountUid: () => 'acct-1',
    candidates: [7911, 7912],
    runStart: RUN_START,
    probe: mappedProbe(new Map([[7911, line1.port], [7912, line2.port]])),
  });
  const results = await observer.observeExits();
  assert.equal(results.find((r) => r.port === 7911).registered, true);
  const conflict = results.find((r) => r.port === 7912);
  assert.equal(conflict.registered, false);
  assert.equal(conflict.conflictWith, 7911);
  // 7912 无池登记（不假装满足两口）
  assert.equal(pool.exitSharedWithOtherAccount(7912, 'acct-1'), null, '冲突口不登记＝事实未知');
  // 冲突证据行落表
  const conflicts = repository.latestConflictPerPort();
  assert.deepEqual(conflicts.map((r) => r.port), [7912]);
  assert.equal(JSON.parse(conflicts[0].detail_json).conflictWith, 7911);
  // 视图：冲突证据＋隔离未知
  const view = observer.portsView();
  const v7912 = view.pixiv.find((v) => v.port === 7912);
  assert.equal(v7912.exitConflict.conflictWith, 7911);
  assert.equal(v7912.isolation, 'unknown');
  assert.equal(v7912.status, 'pending', '出口未登记＝待确认（资格链判整口待确认）');
  assert.deepEqual(await observer.observeExits(7912), [{ port: 7912, registered: false, ip: '9.9.9.9', conflictWith: 7911 }]);
});

test('239 登记链③：观测失败＝不登记＋network_error 行；回显不可解析＝不登记（exitKey null → 待确认）', async (t) => {
  const repository = setupDb(t);
  const pool = createPortPool();
  const echo = await startEcho(t, 'not-an-ip'); // 回显不可解析
  const line1 = await startProxy(t);
  const faultLine = await startProxy(t, { fault: true });
  const observer = createPortObserver({
    repository,
    pool,
    echoUrl: echo.origin,
    candidates: [7911, 7913],
    runStart: RUN_START,
    probe: mappedProbe(new Map([[7911, line1.port], [7913, faultLine.port]])),
  });
  const results = await observer.observeExits();
  assert.deepEqual(results, [
    { port: 7911, registered: false, ip: null },
    { port: 7913, registered: false, ip: null },
  ]);
  // 观测行留痕：7911=4xx（echo 200 但不可解析）、7913=network_error（连接断开）
  const rows = repository.listPortObservations({ kind: null });
  const kinds = new Map(rows.map((r) => [r.port, r.outcome]));
  assert.equal(kinds.get(7911), '4xx');
  assert.equal(kinds.get(7913), 'network_error');
  assert.equal(repository.latestVerifiedExitPerPort().length, 0, '无任何登记');
  assert.equal(pool.exitSharedWithOtherAccount(7913, 'acct-1'), null);
  // 视图：两口均待确认（exitKey null → 既有资格链判待确认，不建第二套资格判定）
  const view = observer.portsView();
  assert.deepEqual(view.pixiv.map((v) => v.status), ['pending', 'pending']);
});

test('239/221 集成：登记行与请求链行同列进 portsView 事件列表（倒序）；隔离三态读池唯一读点', async (t) => {
  const repository = setupDb(t);
  const pool = createPortPool();
  const echo = await startEcho(t, '8.8.8.8');
  const line = await startProxy(t);
  const observer = createPortObserver({
    repository,
    pool,
    echoUrl: echo.origin,
    isolationAccountUid: () => 'acct-1',
    candidates: [7911],
    readNode: async () => 'fixture-node',
    runStart: RUN_START,
    probe: mappedProbe(new Map([[7911, line.port]])),
  });
  await observer.observeExits();
  // 请求链：429 → 切换至他口（链行跨端口）→ 本口 ok（恢复）
  const rec = observer.taskRecorder({ kind: 'works', category: 'P' });
  const token = rec.attempt(7911);
  rec.done(token, { status: 429, headers: { retryAfter: '5' } });
  const view = observer.portsView();
  const v7911 = view.pixiv[0];
  assert.ok(v7911.events.length >= 2, '出口观测行与请求行同列');
  assert.ok(v7911.events[0].ts >= v7911.events[1].ts, '倒序');
  assert.equal(v7911.last429.at != null, true);
  assert.equal(v7911.last429.recovered, false, '429 后无 ok 行＝未恢复（不冒充已恢复）');
  assert.equal(v7911.cooldown != null, true, 'Retry-After=5s 冷却窗在生效');
  assert.equal(v7911.status, 'cooldown');
});
