import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { setupCrawl, createTestEngine, yRecord } from '../crawl/_crawl-fixture.js';

function pending(c, artistId, ready = false) {
  const { id: roundId } = c.rounds.openRescanRound();
  const { task } = c.scheduler.ensureTask({ roundId, artistId, scope: 'full_history' });
  c.repository.updateTask(task.id, { status: 'done' });
  const { workId } = c.admission.admitSourceRecord(yRecord(artistId), { now: c.clock() });
  c.gates.submitCandidate({ roundId, artistId, workId, source: 'Y' });
  c.gates.markScanComplete(roundId);
  if (ready) c.repository.appendTaskEvent({
    taskId: task.id, ts: c.clock(), kind: 'pair',
    detail: { source: 'Y', sourcePid: String(artistId), workId, similarityOk: true, coverOk: true },
  });
  return roundId;
}

test('638 completing a task cannot close an unrelated idle round', async t => {
  const c = setupCrawl(t);
  const idle = c.rounds.openRescanRound();
  c.gates.markScanComplete(idle.id);
  const { id: roundId } = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId, artistId: 8, scope: 'incremental' });
  await createTestEngine(c).executeTask(task);
  assert.equal(c.repository.getRound(roundId).status, 'closed');
  assert.equal(c.repository.getRound(idle.id).status, 'settling');
  await createTestEngine(c).runTasks();
  assert.equal(c.repository.getRound(idle.id).status, 'closed');
});

test('637 recovery respects current selection even when persisted priorities are stale', async t => {
  let selected = 1;
  const c = setupCrawl(t, { isSelected: id => id === selected });
  const rounds = [pending(c, 1), pending(c, 2)];
  selected = 2;
  const order = [];
  await createTestEngine(c, { pairs: {
    cover: async ref => { order.push(ref.sourcePid); return { ok: true }; },
    similarity: async () => ({ ok: true }),
  } }).runTasks();
  assert.deepEqual(order, ['2', '1']);
  for (const id of rounds) assert.equal(c.gates.releaseSet(id).length, 1);
});

test('636 startup yields to cached reads before background publication drains', async t => {
  const c = setupCrawl(t, { isSelected: id => id === 80 });
  const ids = Array.from({ length: 80 }, (_, i) => pending(c, i + 1, true));
  const started = performance.now();
  const job = createTestEngine(c).runTasks();
  await turn();
  const cached = c.gates.releaseSet(ids.at(-1), 80);
  const elapsed = performance.now() - started;
  const unfinished = ids.filter(id => c.repository.getRound(id).status !== 'closed').length;
  console.log({ elapsed, unfinished });
  await job;
  assert.equal(cached.length, 1);
  assert.ok(unfinished > 0, 'foreground read waited for the entire backlog');
  assert.ok(elapsed <= 50, 'cached read exceeded 50 ms');
  assert.ok(ids.every(id => c.repository.getRound(id).status === 'closed'));
});

test('259 closing a cached batch keeps the next foreground read within 50 ms', async t => {
  const c = setupCrawl(t);
  const prior = c.rounds.openRescanRound();
  const current = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: current.id, artistId: 1, scope: 'incremental' });
  for (const round of [prior, current]) {
    for (let workId = 1; workId <= 400; workId++) {
      c.gates.recordChecked({ roundId: round.id, source: 'Y', artistId: 1, workId });
    }
  }
  c.repository.setRoundStatus(prior.id, 'closed');
  const engine = createTestEngine(c);
  const start = performance.now();
  const job = engine.executeTask(task);
  await turn();
  const elapsed = performance.now() - start;
  console.log({ elapsed, checked: 400 });
  await job;
  assert.equal(c.repository.getRound(current.id).status, 'closed');
  assert.ok(elapsed <= 50, 'foreground stalled behind round close');
});

test('637 a selection changed during recovery preempts the next background artist', async t => {
  let selected = 1;
  const c = setupCrawl(t, { isSelected: id => id === selected });
  for (const id of [1, 2, 3]) pending(c, id);
  const order = [];
  await createTestEngine(c, { pairs: {
    async cover(ref) {
      order.push(ref.sourcePid);
      selected = 3;
      return { ok: true };
    },
    similarity: async () => ({ ok: true }),
  } }).runTasks();
  assert.deepEqual(order, ['1', '3', '2']);
});
