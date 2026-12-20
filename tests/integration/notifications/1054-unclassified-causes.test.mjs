// Seq 1054 / 2026-12-19 ruling 13: one artist's unclassified failures (detail.type=null) merge
// only when the actual failure reason is identical. Different reasons are different cards; the
// latest failure of each reason is the clickable target. Baseline-red until the failure key
// includes the real reason for unclassified events.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { notificationEnv } from './_fixture.js';

test('1054 同画师未分类失败：相同原因合并，不同原因分卡且目标各取最新', async (t) => {
  const env = await notificationEnv(t).boot();
  env.db.exec("INSERT INTO artist (id, status) VALUES (9, 'confirmed')");
  const round = env.crawlRepo.createRound({ batchId: 'unclassified', kind: 'incremental', startedAt: 1 });
  let now = 0;
  const scheduler = createScheduler({ repository: env.crawlRepo, isSelected: () => true, clock: () => now });
  const fail = (at, reason) => {
    now = at;
    const task = env.crawlRepo.createTask({
      roundId: round.id, artistId: 9, tier: 1, scope: 'incremental', now: at,
    });
    env.crawlRepo.updateTask(task.id, { status: 'running', updatedAt: at });
    scheduler.failRetryable(env.crawlRepo.getTask(task.id), reason, null);
    return task;
  };

  const firstReset = fail(100, 'socket reset');
  const secondReset = fail(200, 'socket reset');
  const diskBusy = fail(300, 'disk busy');

  const cards = (await env.get('/api/notifications')).cards.filter((card) => card.code === 'B04');
  assert.equal(cards.length, 2, '不同未分类原因必须分卡，相同原因仍合并');
  assert.deepEqual(cards.map((card) => card.count).sort((left, right) => left - right), [1, 2]);

  const merged = cards.find((card) => card.count === 2);
  assert.deepEqual(merged.target, { kind: 'crawl-failure', taskId: secondReset.id });
  assert.equal(merged.lastAt, 200);
  const separate = cards.find((card) => card.count === 1);
  assert.deepEqual(separate.target, { kind: 'crawl-failure', taskId: diskBusy.id });
  assert.equal(separate.lastAt, 300);
  assert.notEqual(firstReset.id, secondReset.id);
});
