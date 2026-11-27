// seq 1 (G-CAND-01): 画师缺失的主来源出「暂无来源」提醒；暂缓期内不出、到期按现行规则重显；
// 来源已找到（含已处理账号）不因暂缓结束制造提醒。
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerArtist, writeBinding, requestArchive, archiveAccount } from '../../../src/server/identity/binding.js';
import { notificationEnv } from './_fixture.js';

const platformsOf = async (get, artistId) =>
  (await get(`/api/notifications/source-reminders/${artistId}`)).items.map((item) => item.platform);

test('B08-1 缺失来源提醒：暂缓隐藏、到期重显、期间找到来源则不再提醒', async (t) => {
  let now = new Date(2027, 0, 15).getTime();
  const { repo, get, post } = await notificationEnv(t).boot({ clock: () => now });
  const artistId = registerArtist(repo);
  writeBinding(repo, { artistId, platform: 'P', accountUid: 'p1' });
  assert.deepEqual(await platformsOf(get, artistId), ['Y', 'D']);

  const { body } = await post('/api/notifications/snooze', { artistId, platform: 'Y' });
  await post('/api/notifications/snooze', { artistId, platform: 'D' });
  assert.deepEqual(await platformsOf(get, artistId), []);
  now = body.until - 1;
  assert.deepEqual(await get(`/api/notifications/source-reminders/${artistId}`), { items: [], nextDueInMs: 1 });

  writeBinding(repo, { artistId, platform: 'D', accountUid: 'd1' });
  now = body.until;
  assert.deepEqual(await platformsOf(get, artistId), ['Y']);
  assert.equal((await get(`/api/notifications/source-reminders/${artistId}`)).nextDueInMs, null);
});

test('B08-1 已归档的来源账号视为已处理，不再制造提醒；未知画师 404', async (t) => {
  const { repo, get } = await notificationEnv(t).boot();
  const artistId = registerArtist(repo);
  const { account } = writeBinding(repo, { artistId, platform: 'Y', accountUid: 'y1' });
  requestArchive(repo, account.id);
  archiveAccount(repo, account.id, { confirmed: true });
  assert.deepEqual(await platformsOf(get, artistId), ['P', 'D']);
  assert.deepEqual(await get(`/api/notifications/source-reminders/${artistId + 1}`), { error: 'artist_not_found' });
});
