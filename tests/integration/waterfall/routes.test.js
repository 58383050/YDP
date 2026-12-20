// B05 M1 集成：/api/waterfall* 端点（§5.1 四端点真 HTTP）与资源管理器定位（seq 696 服务端动作，
// 24 跟随其确认保留段；spawn 注入断言数组参数、路径单一构造）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { createWaterfallEnv, waterfallRoutesOf } from './_waterfall-fixture.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

async function startServer(t, env, spawnCalls) {
  // 端点真装配（B05 M4 §4.1 后 createWaterfallRoutes 只取现成域与 reveal）：spawn 直通注入桩。
  const routes = [...waterfallRoutesOf(env, { spawn: (...args) => spawnCalls.push(args) })];
  const server = http.createServer(createHandler({ routes, staticRoot: env.dir }));
  const port = await listenFree(server);
  t.after(() => new Promise((r) => server.close(r)));
  return `http://127.0.0.1:${port}`;
}

async function call(origin, method, path, body) {
  const res = await fetch(`${origin}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* 非 JSON */
  }
  return { status: res.status, json };
}

test('696 资源管理器定位', async (t) => {
  const env = createWaterfallEnv(t);
  const spawnCalls = [];
  const origin = await startServer(t, env, spawnCalls);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '55', postedAt: 100, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  // 未登记本地文件：如实 404，不猜路径
  assert.deepEqual(await call(origin, 'POST', '/api/waterfall/reveal', { workId }), { status: 404, json: { error: 'local_file_not_found' } });
  env.seed.localFile({
    artistId,
    relPath: 'artist/55 画师.jpg',
    present: 1,
    owned: 1,
    versionId: env.seed.versionIdOf(workId),
  });
  const res = await call(origin, 'POST', '/api/waterfall/reveal', { workId });
  assert.equal(res.status, 200);
  assert.equal(res.json.ok, true);
  // 路径单一构造点：library_root＋rel_path 解析为绝对路径；spawn 数组参数、无 shell 拼接
  assert.deepEqual(spawnCalls, [['explorer', ['/select,', path.resolve('/lib-root', 'artist/55 画师.jpg')], { detached: true, stdio: 'ignore' }]]);
  // 非法请求体：400
  assert.equal((await call(origin, 'POST', '/api/waterfall/reveal', {})).status, 400);
});

test('M1 端点：GET /api/waterfall、GET /page、POST /refresh', async (t) => {
  const env = createWaterfallEnv(t);
  const spawnCalls = [];
  const origin = await startServer(t, env, spawnCalls);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  for (let i = 1; i <= 45; i += 1) {
    const workId = env.seed.work({ source: 'Y', sourcePid: String(i), postedAt: i * 10, tags: [] });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  }
  // 首次加载建立冻结视图：载荷形状（§5.1；未知如实标，此处本地集合已知为真）
  const head = await call(origin, 'GET', '/api/waterfall');
  assert.equal(head.status, 200);
  assert.deepEqual(
    Object.keys(head.json).sort(),
    ['anchor', 'items', 'page', 'pageCount', 'pageCountConfirmed', 'pageCountKnown', 'pageSize', 'total', 'totalKnown', 'version', 'viewId'],
  );
  assert.equal(head.json.pageSize, 40);
  assert.equal(head.json.items.length, 40);
  assert.equal(head.json.pageCount, 2); // 45 张 / 40 一页 → 末页页码随载荷出料（seq 118/119）
  assert.equal(head.json.pageCountConfirmed, true);
  // 目标逻辑页：原子载荷同时携带页码与画面；超界归真正末页（G121）
  const page = await call(origin, 'GET', `/api/waterfall/page?viewId=${encodeURIComponent(head.json.viewId)}&version=${head.json.version}&page=9999`);
  assert.equal(page.status, 200);
  assert.equal(page.json.page, 2);
  assert.equal(page.json.items.length, 5);
  // 旧版本 seek：409 保留旧页并给原因（G122）
  const stale = await call(origin, 'GET', `/api/waterfall/page?viewId=${encodeURIComponent(head.json.viewId)}&version=${head.json.version - 1}&page=1`);
  assert.equal(stale.status, 409);
  assert.equal(stale.json.error, 'stale_view');
  // 主动刷新：只读已有数据重建、原子切换（G122）；不触发抓取（SSE/引擎不被调用——本路由无该依赖）
  const refreshed = await call(origin, 'POST', '/api/waterfall/refresh', { viewId: head.json.viewId });
  assert.equal(refreshed.status, 200);
  assert.equal(refreshed.json.viewId, head.json.viewId); // 刷新属于该浏览文档，视图身份不变
  assert.equal(refreshed.json.version, head.json.version + 1);
  assert.equal(refreshed.json.items.length, 40);
  // 非法 seek 参数：400
  assert.equal((await call(origin, 'GET', '/api/waterfall/page?version=abc&page=1')).status, 400);
});
