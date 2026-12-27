// 145（G-CAND-152）人工停用隐藏按钮与人工恢复可跑；自动探活重入与 1/2/4 月节奏覆盖到真实进程启动补检。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, waitUntil, assertNear, DAY_MS,
} from './_probe-fixture.mjs';

test('145 停用后读面标记 disabled、重启按 1/2/4 月触发、人工恢复只发一次变更且不再探活', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);

  const disabled = await actAccount(srv, acc.accountId, 'disable');
  assert.equal(disabled.applied, true);

  // 按钮隐藏的数据面：真实 GET /api/artist-panel 返回账号健康状态 disabled（零源码文本扫描）。
  const panelBefore = await srv.request('GET', '/api/artist-panel');
  assert.equal(panelBefore.status, 200);
  const artistRow = panelBefore.body.artists.find((a) => a.artistId === acc.artistId);
  assert.ok(artistRow, '画师行必须存在');
  const acctRow = artistRow.accounts.find((a) => a.id === acc.accountId);
  assert.equal(acctRow.health.state, 'disabled');

  const db0 = srv.openDb();
  const plan0 = getRecord(db0, acc.accountId).plan;
  assertNear(plan0.nextDueAt, plan0.disabledAt + 30 * DAY_MS, 2000, '首次节点＝停用后 30 天');

  // 第一个节点：停用后 30 天 → 重启触发真实启动补检 → stage 推进至 1（下一档 60 天）。
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>' });
  const t1 = Date.now();
  patchPlan(db0, acc.accountId, { disabledAt: t1 - 30 * DAY_MS, anchorAt: t1 - 30 * DAY_MS, nextDueAt: t1 - 1000 });
  await srv.restart();
  const db1 = srv.openDb();
  await waitUntil(() => getRecord(db1, acc.accountId).plan.stage === 1, { message: '第一档未推进到 stage 1' });
  assert.equal(upstream.requests.length, 1);
  assertNear(getRecord(db1, acc.accountId).plan.nextDueAt, Date.now() + 60 * DAY_MS, 10_000, '第二档 2 个月');

  // 第二个节点：再推进 60 天 → 重启补检 → stage 推进至 2（下一档 120 天）。
  const t2 = Date.now();
  patchPlan(db1, acc.accountId, { nextDueAt: t2 - 1000 });
  await srv.restart();
  const db2 = srv.openDb();
  await waitUntil(() => getRecord(db2, acc.accountId).plan.stage === 2, { message: '第二档未推进到 stage 2' });
  assert.equal(upstream.requests.length, 2);
  assertNear(getRecord(db2, acc.accountId).plan.nextDueAt, Date.now() + 120 * DAY_MS, 10_000, '第三档 4 个月');

  // 人工恢复：经真实 SSE 只收到一次 panel-changed(normal)，无额外通知。
  const sse = await srv.openSse('/api/artist-panel/stream');
  const restored = await actAccount(srv, acc.accountId, 'normal');
  assert.equal(restored.applied, true);
  const ev = await sse.waitEvent(
    (e) => e.event === 'panel-changed' && e.data?.accountId === acc.accountId && e.data?.change === 'normal',
    5000,
  );
  assert.equal(ev.data.kind, 'account-health');
  await new Promise((resolve) => setTimeout(resolve, 100));
  const accountEvents = sse.events.filter((e) => e.data?.accountId === acc.accountId);
  assert.equal(accountEvents.length, 1, '只有一次面板变更，没有额外通知');
  sse.close();

  const panelAfter = await srv.request('GET', '/api/artist-panel');
  const acctAfter = panelAfter.body.artists.find((a) => a.artistId === acc.artistId).accounts.find((a) => a.id === acc.accountId);
  assert.equal(acctAfter.health.state, 'normal');

  // 人工恢复后即使再次重启，旧停用轮询不再发请求。
  await srv.restart();
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(upstream.requests.length, 2, '人工恢复后旧停用轮询不再发请求');
});
