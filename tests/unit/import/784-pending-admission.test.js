import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createSimilarityDrive } from '../../../src/server/similarity/drive.js';
import { setupCrawl, createTestEngine } from '../crawl/_crawl-fixture.js';

test('only confirmed work gates background admission', async () => {
  const { queue } = fixture();
  const { requestId } = queue.prepareImport({ file: 'backup' });
  assert.equal(queue.isImportPending(), false);
  queue.confirmImport({ requestId });
  assert.equal(queue.isImportPending(), true);
  await queue.drain();
  assert.equal(queue.isImportPending(), false);
});

test('crawl and rescan stop before claim and leave failed work in its existing state', async () => {
  let pending = true;
  const calls = [];
  const engine = createEngine({
    isImportPending: () => pending,
    scheduler: { claimNext: () => { calls.push('increment'); return null; } },
    repository: {
      listTasksByStatus: () => { calls.push('increment-retry'); return []; },
      countActiveIncrementalTasks: () => 0,
      claimNextRescan: () => { calls.push('rescan'); return null; },
      promoteFailedRescan: () => { calls.push('rescan-retry'); return null; },
      listActiveRounds: () => [],
      listPublishableRounds: () => [],
    },
  });
  await engine.runTasks();
  await engine.enqueueRescan();
  assert.deepEqual(calls, []);
  pending = false;
  await engine.runTasks();
  await engine.enqueueRescan();
  assert.deepEqual(calls, ['increment', 'increment-retry', 'rescan', 'rescan-retry']);
});

test('a similarity page entry during import is serviced on the first resume', () => {
  let pending = true;
  const calls = [];
  const drive = createSimilarityDrive({
    isImportPending: () => pending,
    listSelection: () => [42],
    runner: {
      startForSelection: ids => calls.push(['start', ids]),
      runPending: async ({ artistId }) => calls.push(['run', artistId]),
      resume: () => calls.push(['resume']),
    },
  });
  drive.onEntry();
  assert.deepEqual(calls, []);
  pending = false;
  drive.resume();
  assert.deepEqual(calls, [['start', [42]], ['run', 42], ['resume']]);
});

test('784 import pending pauses publication, settlement and round close writes', async (t) => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  crawl.repository.setRoundStatus(round.id, 'running');
  const done = crawl.repository.createTask({
    roundId: round.id, artistId: 5, tier: 1, scope: 'incremental', now: crawl.clock(),
  });
  crawl.repository.updateTask(done.id, { status: 'done' });
  const work = crawl.gates.submitCandidate({ roundId: round.id, source: 'Y', workId: 501, artistId: 5 });
  crawl.repository.appendTaskEvent({
    taskId: done.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: work.work_id, source: 'Y', sourcePid: '501', coverOk: true, similarityOk: true },
  });
  const { queue } = fixture();
  queue.confirmImport({ requestId: queue.prepareImport({ file: 'backup' }).requestId });
  const engine = createTestEngine(crawl, {
    isImportPending: queue.isImportPending,
    accountsOf: () => [],
    fetchRecords: async () => { throw new Error('import pending must not fetch'); },
  });

  await engine.runTasks();
  assert.equal(queue.isImportPending(), true);
  assert.equal(crawl.gates.releaseSet(round.id).length, 0, '导入排队期间不发布');
  assert.equal(
    crawl.repository.listWorksByState(round.id, ['candidate']).length, 1,
    '候选不进入待发布集合',
  );
  assert.equal(
    crawl.db.prepare('SELECT settlement FROM crawl_work WHERE id = ?').get(work.id).settlement,
    'pending_settle',
    '导入排队期间不结算',
  );
  assert.equal(crawl.repository.getRound(round.id).status, 'running', '导入排队期间不关轮');

  await queue.drain();
  assert.equal(queue.isImportPending(), false);
  await engine.runTasks();
  assert.equal(crawl.gates.releaseSet(round.id).length, 1, '导入完成后补发既有已完成作品');
});
