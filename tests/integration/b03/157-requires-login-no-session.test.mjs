// 157（G-CAND-164）需登录时只复用程序已有且合法授权的会话；无会话不因 200 判成功。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, getFaultState,
  profileReply, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('157 需登录且无合法会话：200 也不判恢复', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');
  upstream.set(acc.homepagePath, profileReply(acc.accountUid, { requiresLogin: true }));

  const past = Date.now() - 1000;
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });

  await srv.restart();
  const db = srv.openDb();
  await waitUntil(() => getRecord(db, acc.accountId).plan.lastVerdict === 'uncertain', { message: '等待 157 探活结算' });

  const rec = getRecord(db, acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.lastObservation.reason, 'no_usable_session');
  assert.equal(rec.state, 'disabled');
  assert.equal(getFaultState(db).faults.length, 0);
});
