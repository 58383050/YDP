import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMockPlatform, profileReply, startApp, seedArtistAndAccounts,
  getAccountStatus, getHealthRecord, listEvents,
} from './_945-fixture.mjs';

test('945 复查结算不保留身份复原分支：生产归档账号带归档确认事件且不进入复查', async (t) => {
  const platform = await createMockPlatform(t);
  platform.set('/profile/p/94510', profileReply('94510'));
  const srv = await startApp(t, platform, { prefix: 'r275-b12-945-settle-' });
  const { ids: [archived], db } = await seedArtistAndAccounts(srv, ['94510']);

  const confirm = await srv.request('PATCH', `/api/accounts/${archived}`, {
    status: 'archived', confirmArchive: true,
  });
  assert.equal(confirm.status, 200);
  assert.deepEqual(
    listEvents(db, 'archive_confirmed').map((event) => event.subject),
    [`account:${archived}`],
    '生产归档写者必须在同事务写 archive_confirmed',
  );

  const reviewed = await srv.request('POST', '/api/account-health/archived-review');
  assert.deepEqual(reviewed.body, { checked: 0, restored: 0 }, '已确认归档账号不进入复查');
  assert.equal(getAccountStatus(db, archived), 'archived', '复查结算不得改写身份归档');
  assert.equal(getHealthRecord(db, archived).state, 'active', '身份归档账号未进入健康复查');
  assert.deepEqual(platform.requests, [], '已确认归档账号不触发平台探测');
  assert.equal(listEvents(db, 'archive_restored').length, 0, '复查结算不产生身份复原事件');
});
