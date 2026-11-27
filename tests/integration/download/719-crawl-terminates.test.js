// 719/GM-088：移除画师须同时终止该画师未完成的抓取任务（下载侧已有 abortForArtist）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createRemoval } from '../../../src/server/library/removal.js';

test('719 抓取域终止该画师未完成任务，其他画师与已完成任务不受影响', (t) => {
  const crawl = setupCrawl(t);
  const engine = createTestEngine(crawl);
  const round = crawl.repository.createRound({ batchId: 'b-719', kind: 'incremental', startedAt: 1 });
  const own = crawl.repository.createTask({ roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: 2 });
  const other = crawl.repository.createTask({ roundId: round.id, artistId: 2, tier: 1, scope: 'incremental', now: 3 });
  const done = crawl.repository.createTask({ roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: 4 });
  crawl.repository.updateTask(own.id, { status: 'running' });
  crawl.repository.updateTask(done.id, { status: 'done' });

  const result = engine.abortForArtist(1);
  assert.equal(result.abortedTasks, 1, '只终止该画师的未完成任务');
  assert.equal(crawl.repository.getTask(own.id).status, 'failed_terminal');
  assert.equal(crawl.repository.getTask(done.id).status, 'done', '已完成任务不改写');
  assert.equal(crawl.repository.getTask(other.id).status, 'queued', '其他画师继续');
});

test('719 库域移除编排接线抓取域终止入口，与下载侧同一次移除一并执行', (t) => {
  const calls = [];
  const removal = createRemoval({
    repo: {
      getFolder: () => ({ artist_id: 1 }),
      deleteFilesForArtist: () => calls.push('files'),
      deleteFolder: () => calls.push('folder'),
      transaction: (fn) => fn(),
    },
    identityRepo: { clearForArtist: () => calls.push('identity') },
    renamer: { clearForArtist: () => calls.push('renamer') },
    download: { abortForArtist: (id) => calls.push(`download:${id}`) },
    crawl: { abortForArtist: (id) => calls.push(`crawl:${id}`) },
  });
  const result = removal.removeArtist({ artistId: 1, confirmed: true });
  assert.equal(result.removed, true);
  assert.deepEqual(calls.filter((c) => c.startsWith('crawl:')), ['crawl:1'], '抓取侧终止已接线');
  assert.deepEqual(calls.filter((c) => c.startsWith('download:')), ['download:1']);
  assert.equal(removal.cleanupCount(), 4);
});
