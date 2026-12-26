// 152（G-CAND-159）经可信核对的主页 404/410 才算本轮有效「仍未恢复」；
// 非主页目标（如跳转到作品页）的 404 不冒充主页 404。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, countOpenFaults,
  waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('152 可信主页 404/410 判仍未恢复，跳转到作品页的 404 只判不确定不建故障', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const gone = await seedAccount(srv, { platform: 'p', accountUid: 'uid-404' });
  const gone410 = await seedAccount(srv, { platform: 'y', accountUid: 'uid-410' });
  const nonHome = await seedAccount(srv, { platform: 'p', accountUid: 'uid-artwork-404' });
  for (const acc of [gone, gone410, nonHome]) {
    await actAccount(srv, acc.accountId, 'disable');
  }
  upstream.set(gone.homepagePath, { status: 404, body: '<p>Page not found</p>' });
  upstream.set(gone410.homepagePath, { status: 410, body: '<p>Gone</p>' });
  upstream.set(nonHome.homepagePath, { status: 302, redirectTo: `${upstream.baseUrl}/artworks/1` });
  upstream.set('/artworks/1', { status: 404, body: '<p>Artwork not found</p>' });

  const db0 = srv.openDb();
  const past = Date.now() - 1000;
  for (const acc of [gone, gone410, nonHome]) {
    patchPlan(db0, acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  }

  await srv.restart();
  const db1 = srv.openDb();
  await waitUntil(
    () => getRecord(db1, gone.accountId).plan.lastVerdict !== ''
      && getRecord(db1, gone410.accountId).plan.lastVerdict !== ''
      && getRecord(db1, nonHome.accountId).plan.lastVerdict !== '',
    { message: '等待 404/410/非主页 404 结算' },
  );

  assert.equal(getRecord(db1, gone.accountId).plan.lastVerdict, 'still_not_recovered');
  assert.equal(countOpenFaults(db1, gone.accountId, 'homepage_404'), 1);
  assert.equal(getRecord(db1, gone410.accountId).plan.lastVerdict, 'still_not_recovered');
  assert.equal(countOpenFaults(db1, gone410.accountId, 'homepage_404'), 1);
  assert.equal(getRecord(db1, nonHome.accountId).plan.lastVerdict, 'uncertain');
  assert.equal(countOpenFaults(db1, nonHome.accountId, 'homepage_404'), 0);
});
