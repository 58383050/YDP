// 端口观测记录面单测（B04 M3；seq 221 记录、236 L1→L2/L3 翻转、246 脱敏收口、views 装配）。
// 真实内存库（迁移全量跑）＋真 repository（唯一写者）；池用桩（setExitMapping/exitSharedWithOtherAccount），
// 出网链与真代理/回显的集成断言在 tests/integration/crawl/port-observer.test.js。
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';

const CANDIDATES = [7911, 7912];

function setup(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  const repository = createCrawlRepository(db);
  t.after(() => db.close());
  return repository;
}

function stubPool() {
  const exits = new Map();
  return {
    setExitMapping: (port, key) => exits.set(port, key),
    exitOwner: (key, exceptPort) => [...exits].find(([p, k]) => p !== exceptPort && k === key)?.[0] ?? null,
    exitSharedWithOtherAccount: (port, uid) => {
      const key = exits.get(port);
      if (key == null) return null;
      const shared = [...exits.entries()].some(([p, k]) => p !== port && k === key);
      return uid == null ? shared : shared;
    },
    exits,
  };
}

function makeObserver(repository, overrides = {}) {
  const events = [];
  return {
    events,
    observer: createPortObserver({
      repository,
      pool: stubPool(),
      clock: (() => { let n = 1700000000000; return () => (n += 1000); })(),
      echoUrl: 'http://echo.invalid/ip',
      publish: (e) => events.push(e),
      candidates: CANDIDATES,
      runStart: 1700000000000,
      ...overrides,
    }),
  };
}

test('221 refresh consumes changes without reloading all observations', async context => {
  const repository = setup(context);
  const { observer } = makeObserver(repository);
  const recorder = observer.taskRecorder({ kind: 'ajax' });
  const token = recorder.attempt(7911);
  assert.equal(observer.portsView().pixiv[0].inflight, 1);
  const collapsed = observer.portsView({ eventPorts: new Set() }).pixiv[0];
  assert.deepEqual(collapsed.events, []);
  assert.equal(collapsed.inflight, 1);
  const list = repository.listPortObservations;
  repository.listPortObservations = options => {
    assert.notEqual(options.limit, null, 'unbounded history read during refresh');
    return list(options);
  };
  recorder.done(token, { status: 200 });
  assert.equal(observer.portsView().pixiv[0].run.ok, 1);
  assert.equal((await observer.runtimeView()).requests.ok, 1);
});

test('221/236 记录面：attempt 落 pending 行；done 翻转结果并保留同链 chainId（L1→L2 证据）', (t) => {
  const repository = setup(t);
  const { observer } = makeObserver(repository);
  const rec = observer.taskRecorder({ kind: 'works', category: 'P', batchCount: 120 });
  const token = rec.attempt(7911);
  assert.notEqual(token, null);
  const pending = repository.getPortObservation(token);
  assert.equal(pending.outcome, 'pending');
  assert.equal(pending.port, 7911);
  const chainId = JSON.parse(pending.detail_json).chainId;
  assert.equal(JSON.parse(pending.detail_json).kind, 'works');
  rec.done(token, { status: 200, headers: {} });
  const done = repository.getPortObservation(token);
  assert.equal(done.outcome, 'ok');
  assert.equal(done.status, 200);
  assert.equal(JSON.parse(done.detail_json).chainId, chainId, '同一次请求链逐次尝试共享 chainId');
  assert.equal(JSON.parse(done.detail_json).error, null, 'ok 行不携带错误摘要');
});

test('246 脱敏收口：失败行只存错误类摘要，不含 Cookie/代理认证/令牌/完整代理 URL', (t) => {
  const repository = setup(t);
  const { observer } = makeObserver(repository);
  const rec = observer.taskRecorder({ kind: 'works', category: 'P' });
  const token = rec.attempt(7911);
  rec.done(token, { status: 429, headers: { retryAfter: '30' } });
  const row = repository.getPortObservation(token);
  assert.equal(row.outcome, '429');
  assert.equal(JSON.parse(row.detail_json).retryAfter, '30');
  assert.equal(JSON.parse(row.detail_json).error, 'HTTP 429');
  const text = JSON.stringify(row);
  for (const banned of ['cookie', 'token', 'password', 'proxy-auth', 'Basic ']) {
    assert.equal(text.toLowerCase().includes(banned.toLowerCase()), false, `不得包含 ${banned}`);
  }
});

test('236 L1→L3 翻转：网络错误也翻转为终态；done(null/无 token) 安全不落行', (t) => {
  const repository = setup(t);
  const { observer, events } = makeObserver(repository);
  const rec = observer.taskRecorder({ kind: 'works', category: 'P' });
  const token = rec.attempt(7912);
  rec.done(token, null); // 适配器异常路径：network_error
  assert.equal(repository.getPortObservation(token).outcome, 'network_error');
  rec.done(null, { status: 200 }); // 无 token 安全
  assert.equal(events.some((e) => e.kind === 'port-observation'), true, '记录/翻转发布 crawl-changed');
});

test('221/233 portsView：事件列表本次运行倒序；publish 经 record 通知端口', (t) => {
  const repository = setup(t);
  const runStart = 1700000000000;
  const { observer } = makeObserver(repository, { runStart });
  const rec2 = observer.taskRecorder({ kind: 'works', category: 'P' });
  const t2 = rec2.attempt(7911);
  rec2.done(t2, { status: 200, headers: {} });
  // 二审 E03：倒序义务必须有 ≥2 条真实事件才可判定——夹具补第二条（同口、时钟前进），
  // 使下面的比较无条件执行，不再以「只有 1 条」跳过。
  const rec3 = observer.taskRecorder({ kind: 'works', category: 'P' });
  const t3 = rec3.attempt(7911);
  rec3.done(t3, { status: 429, headers: { retryAfter: '5' } });
  const view = observer.portsView();
  assert.equal(view.pixiv.length, 2, '候选口全集（7911/7912）');
  assert.deepEqual(view.pixiv.map((v) => v.port), [7911, 7912], 'PT04=A 端口号升序');
  const v7911 = view.pixiv.find((v) => v.port === 7911);
  assert.ok(Array.isArray(v7911.events));
  assert.equal(v7911.events.length, 2, '该口本次运行两条真实事件');
  assert.ok(v7911.events[0].ts >= v7911.events[1].ts, '事件倒序（最新在顶）');
  assert.deepEqual(view.other.map((item) => item.source), ['D', 'Y']);
});

test('134 runtimeView：调度状态计数来自 crawl_task 真实行；缓存统计经注入读面', async (t) => {
  const repository = setup(t);
  // 真实落两条任务行（queued/running）验计数来源（round_id 非空：任务必属一轮）
  const round = repository.createRound({ batchId: 'batch-rt-1', kind: 'incremental', startedAt: 1700000000000 });
  const t1 = repository.createTask({ roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: 1700000000000 });
  const t2 = repository.createTask({ roundId: round.id, artistId: 2, tier: 1, scope: 'incremental', now: 1700000000001 });
  repository.updateTask(t2.id, { status: 'running' });
  let cacheCalls = 0;
  const { observer } = makeObserver(repository, {
    cacheStats: () => { cacheCalls += 1; return { entries: 3, unreadable: 0 }; },
  });
  const view = (await observer.runtimeView());
  assert.equal(view.scheduling.queued, 1);
  assert.equal(view.scheduling.running, 1);
  assert.equal(view.scheduling.failedRetryable, 0);
  assert.deepEqual(view.cache.response, { entries: 3, unreadable: 0 });
  assert.equal(cacheCalls, 1, '缓存统计经组合根注入读面取一次');
});

test('239 冲突证据读面：latestVerifiedExitPerPort/latestConflictPerPort 与观测行对账', (t) => {
  const repository = setup(t);
  const { observer } = makeObserver(repository);
  // 记录面直写：7911 verified=1 出口登记行；7912 冲突行（verified=0 + conflictWith）
  observer.record({ port: 7911, kind: 'exit-check', outcome: 'ok', exitIp: '8.8.8.8', verified: 1 });
  observer.record({
    port: 7912, kind: 'exit-check', outcome: 'ok', exitIp: '8.8.8.8', verified: 0,
    detail: { conflictWith: 7911, error: 'exit ip already owned by port 7911' },
  });
  const verified = repository.latestVerifiedExitPerPort();
  assert.deepEqual(verified.map((r) => r.port), [7911]);
  assert.equal(verified[0].exit_ip, '8.8.8.8');
  const conflicts = repository.latestConflictPerPort();
  assert.deepEqual(conflicts.map((r) => r.port), [7912]);
  assert.equal(JSON.parse(conflicts[0].detail_json).conflictWith, 7911);
  // 视图隔离三态：exitSharedWithOtherAccount 桩基于登记事实
  const view = observer.portsView();
  assert.equal(view.pixiv.find((v) => v.port === 7911).exit.ip, '8.8.8.8');
  assert.equal(view.pixiv.find((v) => v.port === 7912).exitConflict.conflictWith, 7911);
  observer.record({ port: 7912, kind: 'exit-check', outcome: 'ok', exitIp: '9.9.9.9', verified: 1 });
  assert.equal(observer.portsView().pixiv.find(row => row.port === 7912).exitConflict, null);
});

test('E13 HTTP 分类：5xx 独立于 4xx；429/网络错误各自归类（分类与统计口径一致）', (t) => {
  const repository = setup(t);
  const { observer } = makeObserver(repository);
  const rec = observer.taskRecorder({ kind: 'works', category: 'P' });
  const outcomes = new Map();
  for (const status of [200, 404, 503, 429]) {
    const token = rec.attempt(7911);
    rec.done(token, { status, headers: {} });
    outcomes.set(status, repository.getPortObservation(token).outcome);
  }
  assert.equal(outcomes.get(200), 'ok');
  assert.equal(outcomes.get(404), '4xx');
  assert.equal(outcomes.get(503), '5xx', '503 不得计入 4xx');
  assert.equal(outcomes.get(429), '429');
  const run = observer.portsView().pixiv.find((v) => v.port === 7911).run;
  assert.equal(run['4xx'], 1);
  assert.equal(run['5xx'], 1, '运行累计按真实类别分账');
  assert.equal(run['429'], 1);
});

test('E11 出口登记：非法段值/IANA 特殊用途段全表都不登记（可验证不足 → 待确认并暂停）', async (t) => {
  const repository = setup(t);
  // 逐段取样覆盖 IANA IPv4 特殊用途登记的非全局可达段；末项为真实全局单播对照。
  const bodies = {
    7911: '999.999.999.999', // 段值越界
    7912: '10.0.0.1', // 私网 10/8
    7913: '127.0.0.1', // 回环 127/8
    7914: '203.0.113.7', // TEST-NET-3（文档用，非全局可达）
    7915: '198.51.100.9', // TEST-NET-2
    7916: '192.0.2.9', // TEST-NET-1
    7917: '100.64.1.1', // 共享地址空间（CGNAT）
    7918: '169.254.3.4', // 链路本地
    7919: '172.20.1.1', // 私网 172.16/12
    7920: '192.168.1.1', // 私网 192.168/16
    7921: '192.0.0.8', // IETF 协议分配
    7922: '198.19.0.1', // 基准测试 198.18/15
    7923: '224.0.0.1', // 组播 224/4
    7924: '240.0.0.1', // 保留 240/4
    7925: '0.0.0.0', // 本网络 0/8
    7926: '192.88.99.1', // 6to4 中继任播（已废弃）
    7927: '8.8.8.8', // 真实全局单播（对照）
  };
  const candidates = Object.keys(bodies).map(Number);
  const observer = createPortObserver({
    repository,
    pool: stubPool(),
    clock: () => 1700000000000,
    runStart: 1700000000000,
    echoUrl: 'http://echo.invalid/ip',
    candidates,
    probe: async (_url, opts) => ({ ok: true, status: 200, body: bodies[opts.egress.port] }),
  });
  const results = await observer.observeExits();
  assert.deepEqual(results, candidates.map((port) => (
    port === 7927
      ? { port, registered: true, ip: '8.8.8.8' }
      : { port, registered: false, ip: null }
  )), '特殊用途段内的地址一律不是可验证出口公网 IP');
  assert.deepEqual(repository.latestVerifiedExitPerPort().map((r) => r.port), [7927]);
  const view = observer.portsView();
  assert.deepEqual(view.pixiv.map((v) => v.status), candidates.map(() => 'pending'));
});

test('E03 查询不截断：本运行 5001 条请求全部进入统计与事件列表（无 5000/200 上限）', async (t) => {
  const repository = setup(t);
  const runStart = 1700000000000;
  const now = runStart + 600000;
  const { observer } = makeObserver(repository, { runStart, clock: () => now });
  for (let i = 0; i < 5001; i += 1) {
    observer.record({
      port: 7911, ts: runStart + i, kind: 'request', outcome: 'ok', status: 200, detail: null,
    });
  }
  const view = observer.portsView({ now });
  const v = view.pixiv.find((p) => p.port === 7911);
  assert.equal(v.run.ok, 5001, '本次运行累计不得被截断');
  assert.equal(v.events.length, 5001, '已记录且可读取的本运行事件全部可查');
  assert.equal((await observer.runtimeView({ now })).requests.ok, 5001, '运行状态全局计数同口径');
});
