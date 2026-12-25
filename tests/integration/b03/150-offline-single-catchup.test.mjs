// 150（G-CAND-157）离线错过多个探活日期后只补检一次，并以实际补检时点重排。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan,
  waitUntil, assertNear, DAY_MS,
} from './_probe-fixture.mjs';

test('150 错过 30/90 天两个节点：启动补检只发一次并按补检时点重排', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>' });

  const now = Date.now();
  const disabledAt = now - 100 * DAY_MS; // 跨过 30 天与 90 天两个正式节点
  patchPlan(srv.openDb(), acc.accountId, {
    disabledAt,
    anchorAt: disabledAt,
    nextDueAt: disabledAt + 30 * DAY_MS,
  });

  await srv.restart();
  const db = srv.openDb();
  await waitUntil(() => getRecord(db, acc.accountId).plan.stage === 2, { message: '等待补检结算' });
  assert.equal(upstream.requests.length, 1, '不为每个过期节点各补发一次');
  const rec = getRecord(db, acc.accountId);
  assert.equal(rec.plan.stage, 2, '按停用以来总时长（100 天）落在第三档');
  assertNear(rec.plan.anchorAt, now, 10_000, '锚点＝实际补检时点');
  assertNear(rec.plan.nextDueAt, now + 120 * DAY_MS, 10_000, '下一次从补检时点起算 4 个月');
  assert.equal(rec.plan.disabledAt, disabledAt, '停用时刻是持久事实，不被补检改写');
});
