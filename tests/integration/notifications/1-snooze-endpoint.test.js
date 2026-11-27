// seq 1 服务端半区：暂缓持久、到期后进下一档、入参校验、随画师清除、进入管理数据备份。
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { notificationEnv } from './_fixture.js';

const URL_PATH = '/api/notifications/snooze';
const rows = (db) => db.prepare('SELECT * FROM source_reminder_snooze').all();

test('B08-1 暂缓落库并跨重启；期内重复提交不推进，到期后按下一档', async (t) => {
  const env = notificationEnv(t);
  let now = new Date(2027, 0, 15).getTime();
  const clock = () => now;
  const first = await env.boot({ clock });
  const artistId = registerArtist(first.repo);

  const one = await first.post(URL_PATH, { artistId, platform: 'Y' });
  assert.deepEqual(one.body, { until: new Date(2027, 1, 15).getTime(), count: 1 });
  assert.deepEqual((await first.post(URL_PATH, { artistId, platform: 'Y' })).body, one.body);
  assert.deepEqual(first.events.map((event) => event.type), ['notifications-changed']);
  first.db.close();

  const second = await env.boot({ clock });
  assert.deepEqual((await second.post(URL_PATH, { artistId, platform: 'Y' })).body, one.body);
  now = one.body.until;
  const two = await second.post(URL_PATH, { artistId, platform: 'Y' });
  assert.deepEqual(two.body, { until: new Date(2027, 3, 15).getTime(), count: 2 });
  assert.equal(rows(second.db).length, 1);
});

test('B08-1 非法画师、来源拒绝且不落库', async (t) => {
  const { db, repo, post, events } = await notificationEnv(t).boot();
  const artistId = registerArtist(repo);
  assert.equal((await post(URL_PATH, { artistId: 0, platform: 'Y' })).status, 400);
  assert.equal((await post(URL_PATH, { artistId, platform: 'K' })).status, 400);
  assert.equal((await post(URL_PATH, { artistId: artistId + 1, platform: 'Y' })).status, 404);
  assert.deepEqual(rows(db), []);
  assert.deepEqual(events, []);
});

test('B08-1 暂缓状态进入管理数据备份，画师移除时随行清除', async (t) => {
  const env = notificationEnv(t);
  const { db, repo, post } = await env.boot();
  const artistId = registerArtist(repo);
  await post(URL_PATH, { artistId, platform: 'D' });

  const { file } = createBackup({ db, backupDir: path.join(env.dir, 'backup'), kind: 'manual' });
  const copy = new DatabaseSync(file, { readOnly: true });
  try {
    assert.equal(rows(copy).length, 1);
  } finally {
    copy.close();
  }

  repo.clearForArtist(artistId);
  assert.deepEqual(rows(db), []);
});
