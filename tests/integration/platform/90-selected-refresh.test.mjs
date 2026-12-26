import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createStartupRefresh } from '../../../src/server/platform/refresh.js';

test('90 selected P accounts precede unselected recovery checks', async context => {
  const { db } = setupCrawl(context);
  const identity = createIdentityRepository(db);
  for (const artistId of [1, 2, 3]) identity.addAccount({ artistId, platform: 'P', accountUid: String(artistId) });
  identity.setSelection(3, true);
  const refresh = createStartupRefresh({
    db, authorization: () => null, governor: { readResponse() {} }, publish() {},
    journal: { append() {}, read: () => [{ type: 'refresh_check_pending', platform: 'P', accountUid: '2' }] },
  });
  const result = await refresh.startRound().done;
  assert.deepEqual(result.pending.map(row => row.accountUid), ['3', '2', '1']);
});
