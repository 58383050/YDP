// 155（G-CAND-162）同一官方域名内确认原账号的合法跳转允许；跨域迁移保持不确定。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, createMockUpstream, seedAccount, actAccount, getRecord, patchPlan,
  getFaultState, profileReply, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('155 同域合法跳转判成功，跨域跳转保持不确定不建故障', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const other = await createMockUpstream(t);

  const sameDomain = await seedAccount(srv, { platform: 'p', accountUid: 'uid-same' });
  const crossDomain = await seedAccount(srv, { platform: 'p', accountUid: 'uid-cross' });
  await actAccount(srv, sameDomain.accountId, 'disable');
  await actAccount(srv, crossDomain.accountId, 'disable');

  upstream.set(sameDomain.homepagePath, {
    status: 302,
    redirectTo: `${upstream.baseUrl}${sameDomain.homepagePath}/home`,
  });
  upstream.set(`${sameDomain.homepagePath}/home`, profileReply('uid-same'));

  upstream.set(crossDomain.homepagePath, {
    status: 302,
    redirectTo: `${other.baseUrl}${crossDomain.homepagePath}`,
  });
  other.set(crossDomain.homepagePath, profileReply('uid-cross'));

  const db0 = srv.openDb();
  const past = Date.now() - 1000;
  for (const acc of [sameDomain, crossDomain]) {
    patchPlan(db0, acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  }

  await srv.restart();
  const db1 = srv.openDb();
  await waitUntil(
    () => getRecord(db1, sameDomain.accountId).plan.lastVerdict !== ''
      && getRecord(db1, crossDomain.accountId).plan.lastVerdict !== '',
    { message: '等待同域/跨域跳转探活结算' },
  );

  assert.equal(getRecord(db1, sameDomain.accountId).plan.lastVerdict, 'success');
  const crossRec = getRecord(db1, crossDomain.accountId);
  assert.equal(crossRec.plan.lastVerdict, 'uncertain');
  assert.equal(crossRec.state, 'disabled');
  assert.equal(getFaultState(db1).faults.length, 0);
});
