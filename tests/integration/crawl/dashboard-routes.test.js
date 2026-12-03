// M3 两 GET 只读端点集成（§5.1；seq 212—247 / 134/263/268 的 HTTP 面）：真库＋真 observer
// 经 createHandler 起真服务。断言：载荷形状、observer 缺席时路由不存在、S04 只读纪律
// （dashboard 面无任何非 GET 路由——探活/重试/切换/清理 0 命中）。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createCrawlRoutes } from '../../../src/server/crawl/routes.js';

function startServer(t, routes) {
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  return listenFree(server).then((port) => {
    t.after(() => server.close());
    return `http://127.0.0.1:${port}`;
  });
}

function buildObserver(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  return createPortObserver({
    repository: createCrawlRepository(db),
    pool: createPortPool(),
    echoUrl: 'http://echo.invalid/ip',
    candidates: [7911, 7912],
    runStart: 1700000000000,
  });
}

test('212/215/213 GET /api/dashboard/ports：候选口全集升序＋池隔离三态＋事件列表（只读）', async (t) => {
  const observer = buildObserver(t);
  const base = await startServer(t, createCrawlRoutes({ queue: {}, isManaged: () => false, observer }));
  const res = await fetch(`${base}/api/dashboard/ports`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') ?? '', /application\/json/);
  const body = await res.json();
  assert.deepEqual(body.pixiv.map((v) => v.port), [7911, 7912], 'PT04=A 端口号升序（候选全集）');
  assert.deepEqual(body.other.map(({ port, source, states }) => [port, source, states.pixivState]), [
    [7907, 'D', 'unknown'],
    [8377, 'Y', 'unknown'],
  ], '262 / R-26：未采集时也有两个已指定的来源端口，状态保持未知');
  const v = body.pixiv[0];
  // 215 首层字段全集（服务端如实 null 的键在载荷中在场）
  for (const key of ['port', 'status', 'stale', 'lastUpdateAt', 'entryPort', 'exit', 'exitConflict', 'isolation', 'nodeRef', 'inflight', 'queued', 'window', 'run', 'cooldown', 'last429', 'switch', 'frequency', 'states', 'events']) {
    assert.ok(key in v, `载荷含 215 字段 ${key}`);
  }
  // 235：代理入口与端口号同一事实（PortCard 标题／PortCardStatus 出口行读点）；
  // nodeStale＝节点映射过期门控（PortCardStatus.vue nodeText2 读点）。
  assert.equal(v.entryPort, v.port);
  assert.equal(typeof v.nodeStale, 'boolean');
  assert.equal(v.queued, null, '池等待队列不可读＝null（不代 0）');
  assert.ok(Array.isArray(v.events), '221 详情事件列表在场');

  const observed = observer.taskRecorder({ kind: 'works', category: 'D' });
  observed.done(observed.attempt(7907), { status: 200, headers: {} });
  observed.done(observed.attempt(9000), { status: 200, headers: {} });
  const next = await (await fetch(`${base}/api/dashboard/ports`)).json();
  assert.deepEqual(next.other.map(({ port, source, states }) => [port, source, states.pixivState]), [
    [7907, 'D', 'ok'],
    [8377, 'Y', 'unknown'],
    [9000, null, 'ok'],
  ], '指定口的真实观测归入同一张卡，其他真实出口继续显示');
});

test('134/263/268 GET /api/dashboard/runtime：请求计数＋调度状态＋缓存健康（封面域 null 如实）', async (t) => {
  const observer = buildObserver(t);
  const base = await startServer(t, createCrawlRoutes({ queue: {}, isManaged: () => false, observer }));
  const res = await fetch(`${base}/api/dashboard/runtime`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok('requests' in body && 'scheduling' in body && 'cache' in body);
  assert.deepEqual(body.scheduling, { queued: 0, running: 0, yielding: 0, failedRetryable: 0 }, '真库无任务＝真实 0');
  assert.equal(body.cache.cover, null, '封面缓存域未接入＝null（未知不代 0）');
  assert.deepEqual(body.cache.response, { entries: 0, unreadable: 0 }, 'cache-governor 只读统计缺省');
});

test('§5.1 observer 缺席＝两 GET 不存在（404）；§5.3 dashboard 面只读（无非 GET 路由）', async (t) => {
  const base = await startServer(t, createCrawlRoutes({ queue: {}, isManaged: () => false }));
  const res = await fetch(`${base}/api/dashboard/ports`);
  assert.equal(res.status, 404, '未装配 observer 时 dashboard 路由不存在');
  const runtime = await fetch(`${base}/api/dashboard/runtime`);
  assert.equal(runtime.status, 404);
  // S04 只读纪律：dashboard 路由面枚举——只允许两个 GET，无任何写路径形态
  const routes = createCrawlRoutes({ queue: {}, isManaged: () => false, observer: buildObserver(t) });
  const dash = routes.filter((r) => r.path.startsWith('/api/dashboard'));
  assert.deepEqual(
    dash.map((r) => `${r.method} ${r.path}`).sort(),
    ['GET /api/dashboard/ports', 'GET /api/dashboard/runtime'],
    'dashboard 面恰两 GET；无探活/重试/切换/清理任何路由（212/218/258/263 负向）',
  );
});
