import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMockPlatform, profileReply, startApp, seedArtistAndAccounts,
  getAccountStatus, getHealthRecord, listEvents,
} from './_945-fixture.mjs';

for (const surface of ['single', 'bulk']) {
  test(`945 ${surface} 在途复查期间确认归档后不得写回 active`, async (t) => {
    const entered = Promise.withResolvers();
    const release = Promise.withResolvers();
    const platform = await createMockPlatform(t, async (_req, res) => {
      entered.resolve();
      await release.promise;
      const reply = profileReply('94577');
      res.writeHead(reply.status, reply.headers);
      res.end(reply.body);
    });
    t.after(() => release.resolve());

    const srv = await startApp(t, platform, { prefix: 'r275-b12-945-inflight-' });
    const { ids: [accountId], db } = await seedArtistAndAccounts(srv, ['94577']);
    const account = `/api/accounts/${accountId}`;

    assert.equal((await srv.request('POST', `${account}/action`, { action: 'disable' })).body.applied, true);
    assert.equal(getHealthRecord(db, accountId).state, 'disabled', 'PATCH 前健康状态为停用');
    assert.equal((await srv.request('PATCH', account, { status: 'pending_archive' })).status, 200);
    assert.equal(listEvents(db, 'archive_confirmed').length, 0);

    const review = srv.request(
      'POST',
      surface === 'bulk' ? '/api/account-health/archived-review' : `${account}/archived-review`,
    );
    review.catch(() => {});
    let timer;
    try {
      await Promise.race([
        entered.promise,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('review did not enter provider')), 3000);
        }),
      ]);
      assert.equal((await srv.request('PATCH', account, { status: 'archived', confirmArchive: true })).status, 200);
    } finally {
      clearTimeout(timer);
      release.resolve();
    }

    const observed = await review;
    assert.deepEqual(observed.body, { checked: 1, restored: 0 });
    assert.equal(getAccountStatus(db, accountId), 'archived');
    assert.equal(getHealthRecord(db, accountId).state, 'disabled', '健康状态保持停用待复查');
    assert.equal(listEvents(db, 'archive_restored').length, 0);
  });
}
