import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMockPlatform, profileReply, startApp, seedArtistAndAccounts,
  getAccountStatus, getHealthRecord, listEvents,
} from './_945-fixture.mjs';

test('945 批量复查首响应后才确认归档：统一结算前不得写回首账号健康态', async (t) => {
  const uids = ['94591', '94592'];
  const arrived = [Promise.withResolvers(), Promise.withResolvers()];
  const releases = [Promise.withResolvers(), Promise.withResolvers()];
  const platform = await createMockPlatform(t, async (_req, res, item) => {
    const accountUid = decodeURIComponent(item.path.split('/').at(-1));
    const index = uids.indexOf(accountUid);
    if (index >= 0) {
      arrived[index].resolve();
      await releases[index].promise;
    }
    const reply = profileReply(accountUid);
    res.writeHead(reply.status, reply.headers);
    res.end(reply.body);
  });
  t.after(() => releases.forEach((release) => release.resolve()));

  const srv = await startApp(t, platform, { prefix: 'r275-b12-945-defer-' });
  const { ids, db } = await seedArtistAndAccounts(srv, uids);
  for (const id of ids) {
    assert.equal((await srv.request('POST', `/api/accounts/${id}/action`, { action: 'disable' })).body.applied, true);
    assert.equal((await srv.request('PATCH', `/api/accounts/${id}`, { status: 'pending_archive' })).status, 200);
  }
  const versionsBefore = ids.map((id) => getHealthRecord(db, id).version);

  const review = srv.request('POST', '/api/account-health/archived-review');
  review.catch(() => {});
  let timer;
  try {
    await Promise.race([
      arrived[0].promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('first request did not arrive')), 3000);
      }),
    ]);
    releases[0].resolve();
    await Promise.race([
      arrived[1].promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('second request did not arrive')), 3000);
      }),
    ]);
    assert.equal(
      getHealthRecord(db, ids[0]).version,
      versionsBefore[0],
      '首响应放行后，批量统一结算前不得写回健康态',
    );
    assert.equal((await srv.request('PATCH', `/api/accounts/${ids[0]}`, {
      status: 'archived', confirmArchive: true,
    })).status, 200);
  } finally {
    clearTimeout(timer);
    releases.forEach((release) => release.resolve());
  }

  const observed = await review;
  assert.deepEqual(observed.body, { checked: 2, restored: 1 });
  assert.equal(getAccountStatus(db, ids[0]), 'archived');
  assert.equal(getAccountStatus(db, ids[1]), 'pending_archive');
  assert.equal(getHealthRecord(db, ids[0]).state, 'disabled');
  assert.equal(getHealthRecord(db, ids[0]).version, versionsBefore[0]);
  assert.equal(getHealthRecord(db, ids[1]).state, 'active');
  assert.equal(getHealthRecord(db, ids[1]).version, versionsBefore[1] + 1);
  assert.equal(listEvents(db, 'archive_restored').length, 0);
});
