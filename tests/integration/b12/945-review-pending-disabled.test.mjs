import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMockPlatform, profileReply, startApp, seedArtistAndAccounts,
  getAccountStatus,
} from './_945-fixture.mjs';
import { loadSfc, renderSfc, byTestId } from '../../unit/web/_notification-sfc.js';

test('945 pending_archive + disabled 同时显示恢复与复查入口，永久注销不显示复查', async (t) => {
  const platform = await createMockPlatform(t);
  for (const uid of ['94501', '94502']) platform.set(`/profile/p/${uid}`, profileReply(uid));
  const srv = await startApp(t, platform, { prefix: 'r275-b12-945-pending-' });
  const { artistId, ids: [manual], db } = await seedArtistAndAccounts(srv, ['94501', '94502']);

  const disable = await srv.request('POST', `/api/accounts/${manual}/action`, { action: 'disable' });
  assert.equal(disable.body.applied, true);
  const pendingResponse = await srv.request('PATCH', `/api/accounts/${manual}`, { status: 'pending_archive' });
  assert.equal(pendingResponse.status, 200);

  const panel = await srv.request('GET', '/api/artist-panel');
  const realArtist = panel.body.artists.find((artist) => artist.artistId === artistId);
  const options = loadSfc('artist-panel/SourceManagerModal.vue', {
    SourceReminders: { name: 'SourceReminders', render: (h) => h('div') },
    tokens: { colors: { light: {}, dark: {} }, layout: {} },
  });
  options.computed.cssVars = () => ({});
  const rows = Object.fromEntries(realArtist.accounts.map((account) => {
    const { tree } = renderSfc(options, {
      artistId,
      panel: { artists: [{ ...realArtist, accounts: [account] }] },
    });
    return [account.accountUid, {
      identity: account.status,
      health: account.health.state,
      restore: byTestId(tree, 'source-manager-restore').length,
      review: byTestId(tree, 'source-manager-review').length,
    }];
  }));
  assert.deepEqual(rows['94501'], {
    identity: 'pending_archive', health: 'disabled', restore: 1, review: 1,
  });
  assert.deepEqual(rows['94502'], {
    identity: 'active', health: 'active', restore: 0, review: 0,
  });

  const review = await srv.request('POST', `/api/accounts/${manual}/archived-review`);
  assert.equal(review.body.checked, 1);
  assert.equal(review.body.restored, 1);
  assert.equal(getAccountStatus(db, manual), 'pending_archive');
});
