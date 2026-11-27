// B05 M2 集成：冻结视图的**文档作用域**（G-CAND-118/119/122；方案 §5.1 把 viewId 列为 GET 与
// /page 的入参）。反证（二审 M2S6-05）：旧实现只保留一份 current——同一浏览器第二页签首次加载
// 就把第一页签的冻结分页换掉，第一页签未刷新却「加载更多」409。本文件走真 HTTP 端点。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createWaterfallEnv, waterfallRoutesOf } from './_waterfall-fixture.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

async function startServer(t, env) {
  const routes = [...waterfallRoutesOf(env, { spawn: () => {} })];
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
  return { status: res.status, json: await res.json() };
}

function seekQuery(viewId, version, page) {
  return `/api/waterfall/page?viewId=${encodeURIComponent(viewId)}&version=${version}&page=${page}`;
}

test('118/119 两浏览文档各自冻结：后建的文档不撤销前一文档仍合法的分页', async (t) => {
  const env = createWaterfallEnv(t);
  const origin = await startServer(t, env);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const release = (sourcePid, postedAt) => {
    const workId = env.seed.work({ source: 'Y', sourcePid: String(sourcePid), postedAt, tags: [] });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  };
  for (let i = 1; i <= 45; i += 1) release(i, i * 10);
  const tabOne = (await call(origin, 'GET', '/api/waterfall')).json;
  assert.equal(tabOne.items.length, 40);
  // 第一页签的冻结快照成员确定后，后台新增一张（46 张）——第二页签的首次加载才看得到它
  release(46, 46 * 10);
  const tabTwo = (await call(origin, 'GET', '/api/waterfall')).json;
  assert.notEqual(tabTwo.viewId, tabOne.viewId); // 每个浏览文档都有自己的视图身份
  // 第二页签建视图后，第一页签的分页仍是**它自己**的冻结快照（45 张→末页 5 张），不是新快照的 6 张
  const one = await call(origin, 'GET', seekQuery(tabOne.viewId, tabOne.version, 2));
  assert.equal(one.status, 200);
  assert.deepEqual({ page: one.json.page, count: one.json.items.length, viewId: one.json.viewId },
    { page: 2, count: 5, viewId: tabOne.viewId });
  const two = await call(origin, 'GET', seekQuery(tabTwo.viewId, tabTwo.version, 2));
  assert.deepEqual({ page: two.json.page, count: two.json.items.length, viewId: two.json.viewId },
    { page: 2, count: 6, viewId: tabTwo.viewId });
  // 第一页签主动刷新：只替换自己的快照（版本单调、成员更新），第二页签的冻结分页不受影响
  const refreshed = await call(origin, 'POST', '/api/waterfall/refresh', { viewId: tabOne.viewId });
  assert.equal(refreshed.status, 200);
  assert.equal(refreshed.json.viewId, tabOne.viewId);
  assert.equal(refreshed.json.version, tabOne.version + 1);
  assert.equal(refreshed.json.items.length, 40);
  const oneNew = await call(origin, 'GET', seekQuery(tabOne.viewId, refreshed.json.version, 2));
  assert.equal(oneNew.json.items.length, 6); // 刷新后是新快照的末页
  const twoStill = await call(origin, 'GET', seekQuery(tabTwo.viewId, tabTwo.version, 2));
  assert.equal(twoStill.status, 200); // 另一文档的快照仍在
  assert.equal(twoStill.json.items.length, 6);
});

test('122 同一文档刷新后旧版本 seek 仍 409；不存在的文档不静默新建', async (t) => {
  const env = createWaterfallEnv(t);
  const origin = await startServer(t, env);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  for (let i = 1; i <= 45; i += 1) {
    const workId = env.seed.work({ source: 'Y', sourcePid: String(i), postedAt: i * 10, tags: [] });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  }
  const head = (await call(origin, 'GET', '/api/waterfall')).json;
  const refreshed = await call(origin, 'POST', '/api/waterfall/refresh', { viewId: head.viewId });
  assert.equal(refreshed.json.version, head.version + 1);
  // 旧版本（同文档）一律拒绝：冻结成员/顺序/页号映射只对当前快照版本成立（G122）
  const stale = await call(origin, 'GET', seekQuery(head.viewId, head.version, 1));
  assert.deepEqual({ status: stale.status, error: stale.json.error }, { status: 409, error: 'stale_view' });
  // 不存在的文档：refresh 如实拒绝，不新建文档盖掉调用方的视图身份
  const ghostRefresh = await call(origin, 'POST', '/api/waterfall/refresh', { viewId: 'wf-ghost' });
  assert.deepEqual({ status: ghostRefresh.status, error: ghostRefresh.json.error }, { status: 409, error: 'stale_view' });
  // 拒绝之后当前文档仍可用：不是「错一次就废掉整页」
  const alive = await call(origin, 'GET', seekQuery(refreshed.json.viewId, refreshed.json.version, 2));
  assert.equal(alive.status, 200);
  // 刷新缺 viewId：与「文档不存在」同一原因码，且不静默新建（被拒请求不带视图身份）
  for (const body of [{}, { strict: null }]) {
    const noDoc = await call(origin, 'POST', '/api/waterfall/refresh', body);
    assert.equal(noDoc.status, 409);
    assert.equal(noDoc.json.error, 'stale_view');
    assert.equal(noDoc.json.viewId, undefined);
  }
  // 「没新建文档」的行为证据：被拒请求不占文档配额（上限 8，最老先出）。若它们各建了一份幽灵
  // 文档，再建 7 份就会把本文档挤出队列，下面的 seek 会 409；实际 200 ⇒ 队列里只有 1＋7 份。
  for (let i = 0; i < 7; i += 1) await call(origin, 'GET', '/api/waterfall');
  const stillAlive = await call(origin, 'GET', seekQuery(refreshed.json.viewId, refreshed.json.version, 1));
  assert.equal(stillAlive.status, 200);
  // GET 只新建文档：带已有身份也得不到「挂回旧文档」效果（同 id / 版本递增都不出现）
  const byGet = await call(origin, 'GET', `/api/waterfall?viewId=${encodeURIComponent(refreshed.json.viewId)}`);
  assert.equal(byGet.status, 200);
  assert.notEqual(byGet.json.viewId, refreshed.json.viewId);
  assert.equal(byGet.json.version, 1);
});
