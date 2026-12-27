import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';

test('615 连续本地抓取也须在任务之间让出事件循环供 HTTP 读请求运行', async t => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  for (const artistId of [1, 2, 3]) crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  const events = [];
  const engine = createTestEngine(crawl, { accountsOf: id => {
    if (events.includes(id)) return [];
    events.push(id);
    if (id === 1) setImmediate(() => events.push('io'));
    return [];
  } });
  await engine.runTasks();
  assert.deepEqual(events, [1, 'io', 2, 3]);
});
