import test from 'node:test';
import assert from 'node:assert/strict';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { notificationEnv } from './_fixture.js';

test('1054 未分类同原因不跨画师合并，显式错误类型不吞并未分类原因', async (t) => {
  const env = await notificationEnv(t).boot();
  env.db.exec("INSERT INTO artist (id, status) VALUES (9, 'confirmed'), (10, 'confirmed')");
  const round = env.crawlRepo.createRound({ batchId: 'unclassified-boundaries', kind: 'incremental', startedAt: 1 });
  let now = 0;
  const scheduler = createScheduler({ repository: env.crawlRepo, isSelected: () => true, clock: () => now });
  const fail = (artistId, at, reason, type) => {
    now = at;
    const task = env.crawlRepo.createTask({
      roundId: round.id,
      artistId,
      tier: 1,
      scope: 'incremental',
      now: at,
    });
    env.crawlRepo.updateTask(task.id, { status: 'running', updatedAt: at });
    scheduler.failRetryable(env.crawlRepo.getTask(task.id), reason, type);
    return task;
  };

  const unclassifiedNine = fail(9, 100, 'socket reset', null);
  const unclassifiedTen = fail(10, 200, 'socket reset', null);
  const typedNine = fail(9, 300, 'socket reset', 'fetch');

  const cards = (await env.get('/api/notifications')).cards
    .filter((card) => card.code === 'B04')
    .sort((left, right) => left.lastAt - right.lastAt);
  assert.equal(cards.length, 3, '不同画师和不同错误类型都不得被同原因吞并');
  assert.deepEqual(cards.map((card) => card.count), [1, 1, 1]);
  assert.deepEqual(cards.map((card) => card.target.taskId), [
    unclassifiedNine.id,
    unclassifiedTen.id,
    typedNine.id,
  ]);
});
