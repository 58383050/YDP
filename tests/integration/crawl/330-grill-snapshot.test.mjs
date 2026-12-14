import test from 'node:test';
import assert from 'node:assert/strict';
import { createTaskFixture, snapshotSideEffects } from './_task-fixture.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

test('330 D005 真轮终快照经 HTTP 展示低频来源与本画师汇总，详情不重算其他画师', async (t) => {
  const f = createTaskFixture(t);
  const old = f.addRound({ batchId: 'old', startedAt: f.now() - 9000 });
  const current = f.addRound({ batchId: 'current' });
  for (const artistId of [1, 2]) {
    f.addArtist(artistId, String(artistId));
    f.addTask({ artistId, roundId: old.id, status: 'done' });
  }
  const task = f.addTask({ artistId: 1, roundId: current.id });
  for (const [artistId, source, workId] of [[1, 'Y', 1], [1, 'K', 2], [1, 'K', 3], [2, 'Q', 4]]) {
    f.addWork({ roundId: old.id, artistId, source, workId });
  }
  f.addWork({ roundId: current.id, artistId: 2, source: 'Y', workId: 5 });
  const measured = [];
  const versions = createVersions(f.db);
  const settlement = createSettlement({ repository: f.repository, listVersions(id) {
    measured.push(id);
    return versions.listByWork(id);
  } });
  const counters = createCounters({ repository: f.repository, settlement });
  const snapshot = counters.roundSnapshot(old.id, { now: f.now() });
  f.repository.appendRoundStat({ roundId: old.id, snapshot, now: f.now() });
  const before = snapshotSideEffects(f.db);
  const origin = await f.startServer();
  const response = await fetch(`${origin}/api/dashboard/tasks/${task.id}`);
  assert.equal(response.status, 200);
  const { history } = await response.json();
  assert.equal(history.rounds.length, 1);
  const result = history.rounds[0].snapshot;
  assert.deepEqual(result.sources.map(s => [s.key, s.main, s.fields.checked]), [['Y', true, 1], ['K', false, 2]]);
  assert.deepEqual(result.sources[1].fields, snapshot.artists[1].sources.K);
  assert.deepEqual(result.sources[1].evidence.filter(row => row.kind === 'work').map(row => row.workId), [2, 3]);
  assert.equal(result.newPages, 3);
  assert.deepEqual(result.workCounts, { completeWorks: 3, partialWorks: 0 });
  assert.deepEqual(history.rounds[0].summary, {
    newPages: 4, workCounts: { completeWorks: 4, partialWorks: 0 },
  });
  assert.equal(snapshotSideEffects(f.db), before);
  measured.length = 0;
  counters.roundSnapshot(current.id, { now: f.now(), artistId: 1 });
  assert.deepEqual(measured, [], '单任务读面不应测量旁人作品');
});
