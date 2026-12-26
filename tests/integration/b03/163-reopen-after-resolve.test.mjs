// 163（G-CAND-170）人工正常或探活恢复不构成永久豁免：主待办已解决后再次可信 404 仍进处理区。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, patchPlan, getFaultState,
  countOpenFaults, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('163 已解决后再次可信 404 重新进入处理区', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>' });

  assert.equal((await actAccount(srv, acc.accountId, 'disable')).applied, true);
  let past = Date.now() - 1000;
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  await srv.restart();
  let db = srv.openDb();
  await waitUntil(() => countOpenFaults(db, acc.accountId, 'homepage_404') === 1, { message: '等待首次 404 建故障' });

  // 人工正常：只解决该次主页故障，不写永久白名单
  assert.equal((await actAccount(srv, acc.accountId, 'normal')).applied, true);
  const resolved = getFaultState(db).faults.find((f) => f.accountId === acc.accountId);
  assert.equal(resolved.state, 'resolved');

  // 再次停用后新一轮可信 404：同一共享故障 ID 重新进入处理区
  assert.equal((await actAccount(srv, acc.accountId, 'disable')).applied, true);
  past = Date.now() - 1000;
  patchPlan(db, acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  await srv.restart();
  db = srv.openDb();
  await waitUntil(() => countOpenFaults(db, acc.accountId, 'homepage_404') === 1, { message: '等待二次 404 重新 open' });

  const reopened = getFaultState(db).faults.find((f) => f.accountId === acc.accountId);
  assert.equal(reopened.state, 'open');
  assert.equal(reopened.issue, resolved.issue, '同一共享故障标识，不是第二套待办');
});
