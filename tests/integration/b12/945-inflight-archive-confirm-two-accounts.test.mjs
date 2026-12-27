import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMockPlatform, profileReply, startApp, seedArtistAndAccounts,
  getAccountStatus, getHealthRecord, listEvents,
} from './_945-fixture.mjs';

test('945 两账号批量复查：首账号在途确认归档后跳过写回，次账号正常恢复', async (t) => {
  const uids = ['94581', '94582'];
  const entered = Promise.withResolvers();
  const release = Promise.withResolvers();
  const platform = await createMockPlatform(t, async (_req, res, item) => {
    const accountUid = decodeURIComponent(item.path.split('/').at(-1));
    entered.resolve();
    await release.promise;
    const reply = profileReply(accountUid);
    res.writeHead(reply.status, reply.headers);
    res.end(reply.body);
  });
  t.after(() => release.resolve());

  const srv = await startApp(t, platform, { prefix: 'r275-b12-945-two-' });
  const { ids, db } = await seedArtistAndAccounts(srv, uids);
  for (const id of ids) {
    assert.equal((await srv.request('POST', `/api/accounts/${id}/action`, { action: 'disable' })).body.applied, true);
    assert.equal((await srv.request('PATCH', `/api/accounts/${id}`, { status: 'pending_archive' })).status, 200);
  }

  const review = srv.request('POST', '/api/account-health/archived-review');
  review.catch(() => {});
  let timer;
  try {
    await Promise.race([
      entered.promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('review did not enter provider')), 3000);
      }),
    ]);
    assert.equal((await srv.request('PATCH', `/api/accounts/${ids[0]}`, {
      status: 'archived', confirmArchive: true,
    })).status, 200);
  } finally {
    clearTimeout(timer);
    release.resolve();
  }

  const observed = await review;
  assert.deepEqual(observed.body, { checked: 2, restored: 1 });
  assert.equal(getAccountStatus(db, ids[0]), 'archived');
  assert.equal(getAccountStatus(db, ids[1]), 'pending_archive');
  assert.equal(getHealthRecord(db, ids[0]).state, 'disabled');
  assert.equal(getHealthRecord(db, ids[1]).state, 'active');
  assert.equal(listEvents(db, 'archive_restored').length, 0);
});
