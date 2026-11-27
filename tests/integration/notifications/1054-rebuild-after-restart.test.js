// seq 1054 (G30/N04): 重启按真实任务与待办重建活动通知；不删改提供方业务数据；无通知持久表。
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerArtist, writeBinding, requestArchive } from '../../../src/server/identity/binding.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { notificationEnv } from './_fixture.js';

test('B08-1054 重启后 GET 按活体事实重建出同一组卡，业务数据零删改', async (t) => {
  const env = notificationEnv(t);
  const first = await env.boot();
  const artistId = registerArtist(first.repo);
  const { account } = writeBinding(first.repo, {
    artistId, platform: 'P', accountUid: 'u1', displayName: '甲', origin: 'manual',
  });
  requestArchive(first.repo, account.id);
  first.review.receiveItem({ kind: 'artist_label', subjectKey: 'tag-1' });
  const round = first.crawlRepo.createRound({ batchId: 'b1', kind: 'incremental', startedAt: 10 });
  const task = first.crawlRepo.createTask({ roundId: round.id, artistId, tier: 1, scope: 'incremental', now: 20 });
  createScheduler({ repository: first.crawlRepo, isSelected: () => false, clock: () => 30 })
    .failRetryable(first.crawlRepo.getTask(task.id), 'timeout', 'fetch');

  const snapshot = (db) =>
    ['account', 'review_item', 'crawl_task'].map((table) => db.prepare(`SELECT * FROM ${table} ORDER BY id`).all());
  const before = await first.get('/api/notifications');
  assert.deepEqual(before.cards.map((card) => card.code).sort(), ['A03', 'B04', 'S10-2']);
  const data = snapshot(first.db);
  first.db.close();

  const second = await env.boot();
  const after = await second.get('/api/notifications');
  assert.notEqual(after.runId, before.runId);
  assert.deepEqual(after.cards, before.cards);
  assert.deepEqual(snapshot(second.db), data);
  const tables = second.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
  assert.deepEqual(tables.filter((row) => /notification/i.test(row.name)), []);
});
