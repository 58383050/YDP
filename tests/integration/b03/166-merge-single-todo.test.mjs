// 166（G-CAND-174）同账号同类未解决 404 归并为一个主待办，逐次有效 404 留事件历史。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, patchPlan, getFaultState,
  countOpenFaults, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('166 两次可信 404 只建一个主待办、事件挂在同一待办下', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>' });

  const past = Date.now() - 1000;
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  await srv.restart();
  let db = srv.openDb();
  await waitUntil(() => getFaultState(db).events.filter((e) => e.eventType === '404').length === 1, { message: '等待第一次 404' });

  patchPlan(db, acc.accountId, { nextDueAt: Date.now() - 1000 });
  await srv.restart();
  db = srv.openDb();
  await waitUntil(() => getFaultState(db).events.filter((e) => e.eventType === '404').length === 2, { message: '等待第二次 404' });

  assert.equal(countOpenFaults(db, acc.accountId, 'homepage_404'), 1, '只有一个未解决主待办');
  const st = getFaultState(db);
  const events = st.events.filter((e) => e.eventType === '404');
  assert.equal(events.length, 2, '两次有效 404 各留一条历史');
  assert.equal(events[0].faultId, events[1].faultId, '两条事件挂同一主待办');
  assert.equal(events[0].voided, 0);

  const issue = st.faults.find((f) => f.accountId === acc.accountId).issue;
  const faultRes = await srv.request('GET', `/api/accounts/faults/${encodeURIComponent(issue)}`);
  assert.equal(faultRes.status, 200);
  assert.equal(faultRes.body.state, 'open');
  assert.equal(faultRes.body.events.length, 2);
});
