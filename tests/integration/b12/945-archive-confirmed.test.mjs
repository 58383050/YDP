import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMockPlatform, profileReply, startApp, seedArtistAndAccounts,
  getAccountStatus, getHealthRecord,
} from './_945-fixture.mjs';
import { loadSfc, renderSfc, byTestId } from '../../unit/web/_notification-sfc.js';

test('945-archive-confirmed after manual disable keeps user-confirmed archive', async (t) => {
  const platform = await createMockPlatform(t);
  platform.set('/profile/p/94501', profileReply('94501'));
  const srv = await startApp(t, platform, { prefix: 'r275-b12-945-confirmed-' });
  const { artistId, ids: [accountId], db } = await seedArtistAndAccounts(srv, ['94501']);

  const disable = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'disable' });
  assert.equal(disable.body.applied, true);
  const pending = await srv.request('PATCH', `/api/accounts/${accountId}`, { status: 'pending_archive' });
  assert.equal(pending.status, 200);
  const notices = await srv.request('GET', '/api/notifications/pending-archives');
  assert.equal(notices.body.items.some((item) => item.accountId === accountId), true);
  const confirm = await srv.request('PATCH', `/api/accounts/${accountId}`, {
    status: 'archived', confirmArchive: true,
  });
  assert.equal(confirm.status, 200);

  const panel = await srv.request('GET', '/api/artist-panel');
  const row = panel.body.artists.find((artist) => artist.artistId === artistId).accounts
    .find((account) => account.id === accountId);
  const options = loadSfc('artist-panel/SourceManagerModal.vue', {
    SourceReminders: { name: 'SourceReminders', render: (h) => h('div') },
    tokens: { colors: { light: {}, dark: {} }, layout: {} },
  });
  options.computed.cssVars = () => ({});
  const { tree } = renderSfc(options, { artistId, panel: { artists: [{ artistId, name: 'artist', accounts: [row] }] } });
  const reviewButtons = byTestId(tree, 'source-manager-review').length;
  const individual = await srv.request('POST', `/api/accounts/${accountId}/archived-review`);

  assert.deepEqual({
    reviewButtons,
    body: individual.body,
    identity: getAccountStatus(db, accountId),
    health: getHealthRecord(db, accountId).state,
    requests: platform.requests.map((request) => request.path),
  }, {
    reviewButtons: 0,
    body: { checked: 0, restored: 0 },
    identity: 'archived',
    health: 'disabled',
    requests: [],
  });
});
