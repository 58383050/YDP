import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMockPlatform, profileReply, startApp, seedArtistAndAccounts,
  getAccountStatus, getHealthRecord,
} from './_945-fixture.mjs';
import { loadSfc, renderSfc, byTestId } from '../../unit/web/_notification-sfc.js';

test('945 复查只处理人工停用账号：健康域恢复，身份状态不被复查改写，UI 入口经复查', async (t) => {
  const platform = await createMockPlatform(t);
  for (const uid of ['94501', '94502', '94503', '94504']) platform.set(`/profile/p/${uid}`, profileReply(uid));
  const srv = await startApp(t, platform, { prefix: 'r275-b12-945-panel-' });
  const { artistId, ids: [manual, permanent, pendingAccount, manualArchived], db } = await seedArtistAndAccounts(
    srv,
    ['94501', '94502', '94503', '94504'],
  );
  assert.equal((await srv.request('PATCH', `/api/accounts/${pendingAccount}`, { status: 'pending_archive' })).status, 200);

  const sse = await srv.openSse('/api/artist-panel/stream');
  const disable = await srv.request('POST', `/api/accounts/${manual}/action`, { action: 'disable' });
  assert.equal(disable.status, 200);
  assert.equal(disable.body.applied, true);
  const disableArchived = await srv.request('POST', `/api/accounts/${manualArchived}/action`, { action: 'disable' });
  assert.equal(disableArchived.body.applied, true);
  assert.equal(getAccountStatus(db, manualArchived), 'active', '复查对象只能来自健康停用，身份仍为 active');

  const panel = await srv.request('GET', '/api/artist-panel');
  const options = loadSfc('artist-panel/SourceManagerModal.vue', {
    SourceReminders: { name: 'SourceReminders', render: (h) => h('div') },
    tokens: { colors: { light: {}, dark: {} }, layout: {} },
  });
  options.computed.cssVars = () => ({});
  const realArtist = panel.body.artists.find((artist) => artist.artistId === artistId);
  const uiRows = Object.fromEntries(realArtist.accounts.map((account) => {
    const { tree } = renderSfc(options, { artistId, panel: { artists: [{ ...realArtist, accounts: [account] }] } });
    return [account.accountUid, {
      identity: account.status,
      health: account.health.state,
      review: byTestId(tree, 'source-manager-review').length,
      displayed: byTestId(tree, 'source-manager-status')[0].children[0].text.trim(),
    }];
  }));
  assert.deepEqual(
    uiRows['94501'],
    { identity: 'active', health: 'disabled', review: 1, displayed: '已归档' },
    '真实手动停用必须在来源管理显示归档及复查入口',
  );

  const review = await srv.request('POST', '/api/account-health/archived-review');
  assert.deepEqual(review.body, { checked: 2, restored: 2 }, '只复查两名人工停用账号');
  assert.equal(getHealthRecord(db, manual).state, 'active', '人工停用账号经健康域恢复');
  assert.equal(getHealthRecord(db, manualArchived).state, 'active');
  assert.equal(getAccountStatus(db, manualArchived), 'active', '复查只恢复健康状态，不改写身份状态');
  assert.equal(getAccountStatus(db, permanent), 'active', '非健康停用账号不进入复查');
  assert.equal(getAccountStatus(db, pendingAccount), 'pending_archive', '待归档确认保持');
  assert.deepEqual(
    platform.requests.map((request) => request.path).sort(),
    ['/profile/p/94501', '/profile/p/94504'],
    '只探测人工停用账号，不探测永久注销归档',
  );
  const reviewedEvent = await sse.waitEvent((ev) => ev.data?.kind === 'archived-review', 5000);
  assert.equal(reviewedEvent.data.kind, 'archived-review');
  sse.close();

  const pending = await srv.request('GET', '/api/notifications/pending-archives');
  assert.deepEqual(pending.body.items.map((item) => item.accountId), [pendingAccount], '通知清单与同一 SQLite 状态同步');
  const again = await srv.request('POST', '/api/account-health/archived-review');
  assert.equal(again.body.checked, 0, '低频复查周期未到不重复检查');

  const redisable = await srv.request('POST', `/api/accounts/${manual}/action`, { action: 'disable' });
  assert.equal(redisable.body.applied, true);
  const uiReview = await srv.request('POST', `/api/accounts/${manual}/archived-review`);
  assert.deepEqual(uiReview.body, { checked: 1, restored: 1 });
  assert.equal(getHealthRecord(db, manual).state, 'active');
  const permanentReview = await srv.request('POST', `/api/accounts/${permanent}/archived-review`);
  assert.deepEqual(permanentReview.body, { checked: 0, restored: 0 }, '非健康停用账号不进入复查');
  assert.equal(getAccountStatus(db, permanent), 'active');
});
