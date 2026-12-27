// 148（G-CAND-155）停用账号主页探活只探「已保存身份」的同一账号真实主页。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, profileReply, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('148 每个停用账号只探自己已保存身份的主页', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const a = await seedAccount(srv, { platform: 'p', accountUid: 'uid-a' });
  const b = await seedAccount(srv, { platform: 'y', accountUid: 'uid-b' });
  await actAccount(srv, a.accountId, 'disable');
  await actAccount(srv, b.accountId, 'disable');
  upstream.set(a.homepagePath, profileReply('uid-a'));
  upstream.set(b.homepagePath, profileReply('uid-b'));

  const db0 = srv.openDb();
  const past = Date.now() - 1000;
  patchPlan(db0, a.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  patchPlan(db0, b.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });

  await srv.restart();
  const db1 = srv.openDb();
  await waitUntil(
    () => getRecord(db1, a.accountId).plan.lastVerdict === 'success'
      && getRecord(db1, b.accountId).plan.lastVerdict === 'success',
    { message: '等待两个停用账号完成探活' },
  );
  assert.deepEqual(
    upstream.requests.map((r) => r.path).sort(),
    [a.homepagePath, b.homepagePath].sort(),
    '只请求两个已保存账号各自的主页，没有额外地址',
  );
  assert.equal(getRecord(db1, a.accountId).plan.lastVerdict, 'success');
  assert.equal(getRecord(db1, b.accountId).plan.lastVerdict, 'success');
});
