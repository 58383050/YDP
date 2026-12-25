// 156（G-CAND-163）官方最终 URL 的账号标识与正常主页结构共同核验：
// 最终 URL 指向他人账号、或页面不是正常主页结构，都不判成功。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, getFaultState,
  profileReply, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('156 最终 URL 账号标识不符或主页结构不正常都不判成功', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const wrongUid = await seedAccount(srv, { platform: 'p', accountUid: 'uid-mine' });
  const notProfile = await seedAccount(srv, { platform: 'y', accountUid: 'uid-login' });
  for (const acc of [wrongUid, notProfile]) {
    await actAccount(srv, acc.accountId, 'disable');
  }
  upstream.set(wrongUid.homepagePath, {
    status: 302,
    redirectTo: `${upstream.baseUrl}/profile/p/someone-else`,
  });
  upstream.set('/profile/p/someone-else', profileReply('someone-else'));
  upstream.set(notProfile.homepagePath, profileReply('uid-login', { pageKind: 'login' }));

  const db0 = srv.openDb();
  const past = Date.now() - 1000;
  for (const acc of [wrongUid, notProfile]) {
    patchPlan(db0, acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  }

  await srv.restart();
  const db1 = srv.openDb();
  await waitUntil(
    () => getRecord(db1, wrongUid.accountId).plan.lastVerdict !== ''
      && getRecord(db1, notProfile.accountId).plan.lastVerdict !== '',
    { message: '等待 156 探活结算' },
  );

  assert.equal(getRecord(db1, wrongUid.accountId).plan.lastVerdict, 'uncertain');
  assert.equal(getRecord(db1, notProfile.accountId).plan.lastVerdict, 'uncertain');
  assert.equal(getFaultState(db1).faults.length, 0);
});
