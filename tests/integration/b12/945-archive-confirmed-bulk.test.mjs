import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMockPlatform, profileReply, startApp, seedArtistAndAccounts,
  getAccountStatus, getHealthRecord,
} from './_945-fixture.mjs';
import { loadSfc, renderSfc, byTestId } from '../../unit/web/_notification-sfc.js';

test('945-archive-confirmed bulk review keeps user-confirmed archive', async (t) => {
  const platform = await createMockPlatform(t);
  for (const uid of ['94501', '94502']) platform.set(`/profile/p/${uid}`, profileReply(uid));
  const srv = await startApp(t, platform, { prefix: 'r275-b12-945-confirmed-bulk-' });
  const { artistId, ids: [confirmed, pending], db } = await seedArtistAndAccounts(srv, ['94501', '94502']);

  for (const accountId of [confirmed, pending]) {
    const disable = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'disable' });
    assert.equal(disable.body.applied, true);
    const request = await srv.request('PATCH', `/api/accounts/${accountId}`, { status: 'pending_archive' });
    assert.equal(request.status, 200);
  }
  const confirm = await srv.request('PATCH', `/api/accounts/${confirmed}`, {
    status: 'archived', confirmArchive: true,
  });
  assert.equal(confirm.status, 200);

  const panel = await srv.request('GET', '/api/artist-panel');
  const row = panel.body.artists.find((artist) => artist.artistId === artistId).accounts
    .find((account) => account.id === confirmed);
  const options = loadSfc('artist-panel/SourceManagerModal.vue', {
    SourceReminders: { name: 'SourceReminders', render: (h) => h('div') },
    tokens: { colors: { light: {}, dark: {} }, layout: {} },
  });
  options.computed.cssVars = () => ({});
  const { tree } = renderSfc(options, { artistId, panel: { artists: [{ artistId, name: 'artist', accounts: [row] }] } });
  const reviewButtons = byTestId(tree, 'source-manager-review').length;
  const bulk = await srv.request('POST', '/api/account-health/archived-review');

  assert.deepEqual({
    reviewButtons,
    body: bulk.body,
    confirmedIdentity: getAccountStatus(db, confirmed),
    confirmedHealth: getHealthRecord(db, confirmed).state,
    pendingHealth: getHealthRecord(db, pending).state,
    requests: platform.requests.map((request) => request.path).sort(),
  }, {
    reviewButtons: 0,
    body: { checked: 1, restored: 1 },
    confirmedIdentity: 'archived',
    confirmedHealth: 'disabled',
    pendingHealth: 'active',
    requests: ['/profile/p/94502'],
  });
});
