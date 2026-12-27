import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from './_crawl-fixture.js';

test('637 结算只取一次待发布集合，跨源同作品独立判定，同源多条成功回执只发布一次', (t) => {
  const { repository, gates, rounds, clock } = setupCrawl(t);
  const roundId = rounds.ensureStartupRound().id;
  const task = repository.createTask({ roundId, artistId: 1, tier: 1, scope: 'incremental', now: clock() });
  const submit = (source, workId, artistId) => gates.submitCandidate({ roundId, source, workId, artistId });
  const y = submit('Y', 101, 1);
  submit('D', 101, 1);
  const other = submit('Y', 102, 2);
  gates.markScanComplete(roundId);
  function receipt(source, workId, sourcePid, similarityOk) {
    repository.appendTaskEvent({
      taskId: task.id, ts: clock(), kind: 'pair', detail: { source, workId, sourcePid, similarityOk },
    });
  }
  receipt('Y', 102, '1', true);
  receipt('D', 101, '2', false);
  receipt('Y', 101, '3', true);
  receipt('Y', 101, '4', true);
  for (let i = 0; i < 100; i++) receipt('Y', 200 + i, String(200 + i), true);
  const list = repository.listWorksByState;
  let reads = 0;
  repository.listWorksByState = (...args) => {
    reads++;
    return list(...args);
  };
  assert.deepEqual(gates.applySimilarity(roundId), { released: [other.id, y.id], pending: 1 });
  assert.equal(repository.getWork(y.id).release_state, 'partial_released');
  assert.equal(repository.getWork(other.id).release_state, 'released');
  assert.equal(reads, 1);
});
