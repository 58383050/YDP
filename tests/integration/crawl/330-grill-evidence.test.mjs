import test from 'node:test';
import assert from 'node:assert/strict';
import { createTaskFixture, NOW, snapshotSideEffects } from './_task-fixture.js';
import { createResultsFixture } from './_results-fixture.js';

function seed(f) {
  f.addArtist(1, '甲');
  f.addArtist(2, '乙');
  const { id: roundId } = f.addRound({ batchId: 'old' });
  const task = artistId => f.repository.createTask({ roundId, artistId, tier: 1, scope: 'incremental', now: NOW });
  const { id: taskId } = task(1);
  const event = (kind, detail, id = taskId) => f.repository.appendTaskEvent({ taskId: id, kind, detail, ts: NOW });
  event('failure', { source: 'P', chainId: 'c', reason: 'timeout' });
  event('recovery', { chainId: 'c', reason: 'recovered' });
  event('failure', { reason: 'save' });
  event('failure', { source: 'D', reason: 'other' }, task(2).id);
  event('p_valid_detail', { sourcePid: '123', basic: true, pagesTotal: 4, pagesComplete: 3 });
  f.repository.recordParticipation({ batchId: 'old', artistId: 1, source: 'P', at: NOW });
  f.db.exec("INSERT INTO work VALUES (11, 100); INSERT INTO work_source(work_id,source,source_pid) VALUES (11,'P','123')");
  f.addWork({ roundId, artistId: 1, source: 'P', workId: 11 });
  return roundId;
}

function verify(evidence, taskEvents) {
  assert.ok(evidence.some(e => e.kind === 'work' && e.sourcePid === '123' && e.workId === 11));
  assert.deepEqual(evidence.filter(e => e.chainId).map(e => e.kind), ['failure', 'recovery']);
  assert.deepEqual(taskEvents.map(e => e.reason), ['save']);
}

test('326/330 D008 D009 多画师整轮汇总与旧轮来源、未归源故障分离', t => {
  const f = createTaskFixture(t);
  const roundId = seed(f);
  f.repository.appendRoundStat({ roundId, now: NOW, snapshot: { newPages: 91,
    workCounts: { completeWorks: 10, partialWorks: null },
    artists: { 1: { newPages: 3, sources: { P: { checked: 1, validDetail: 1 } } } } } });
  const current = f.addRound({ batchId: 'now', startedAt: NOW });
  const task = f.addTask({ roundId: current.id, artistId: 1 });
  const before = snapshotSideEffects(f.db);
  const [r] = f.view.taskDetail(task.id).history.rounds;
  assert.equal(r.summary.newPages, 91);
  assert.equal(r.summary.workCounts.partialWorks, null);
  assert.equal(r.snapshot.newPages, 3);
  assert.deepEqual(r.snapshot.sources.map(s => s.key), ['P']);
  verify(r.snapshot.sources[0].evidence, r.taskEvents);
  assert.equal(snapshotSideEffects(f.db), before);
});

test('249 D010 有旧参与或快照但缺任务关联，不能确证为空', t => {
  const f = createTaskFixture(t);
  f.addArtist(1, '甲');
  const old = f.addRound({ batchId: 'old' });
  const current = f.addRound({ batchId: 'now', startedAt: NOW });
  const task = f.addTask({ roundId: current.id, artistId: 1 });
  const history = () => f.view.taskDetail(task.id).history;
  assert.equal(history().confirmedEmpty, true);
  f.repository.recordParticipation({ batchId: 'old', artistId: 1, source: 'Y', at: NOW });
  assert.equal(history().confirmedEmpty, false);
  assert.equal(history().incomplete, true);
  assert.deepEqual(history().rounds, []);
  f.db.exec('DELETE FROM crawl_participation');
  f.repository.appendRoundStat({ roundId: old.id, now: NOW, snapshot: { artists: { 1: {} } } });
  assert.equal(history().incomplete, true);
  f.addTask({ roundId: old.id, artistId: 1 });
  assert.equal(history().rounds.length, 1);
});

test('249/330 D010 损坏快照不伪造空历史或整轮零值，已有作品仍可读', t => {
  const f = createTaskFixture(t);
  const roundId = seed(f);
  const current = f.addRound({ batchId: 'now', startedAt: NOW });
  const task = f.addTask({ roundId: current.id, artistId: 1 });
  f.db.prepare('INSERT INTO crawl_round_stat(round_id,taken_at,snapshot_json) VALUES (?,?,?)')
    .run(roundId, NOW, '{');
  const history = f.view.taskDetail(task.id).history;
  assert.equal(history.incomplete, true);
  assert.equal(history.confirmedEmpty, false);
  assert.equal(history.rounds[0].summary, null);
  const [p] = history.rounds[0].snapshot.sources;
  assert.equal(p.fields.newPages, null);
  verify(p.evidence, history.rounds[0].taskEvents);
});

test('342/366 D011 D012 批次来源展示 P 三项与任务事件且不串画师', async t => {
  const f = createResultsFixture(t);
  seed(f);
  const res = await fetch((await f.startServer()) + '/api/dashboard/results?page=1');
  const [g] = (await res.json()).groups;
  assert.deepEqual(g.sources.map(s => s.key), ['P']);
  const [p] = g.sources;
  assert.equal(p.validDetail, 1);
  assert.equal(p.basicDetail, 1);
  assert.deepEqual(p.pageInfo, { complete: 3, total: 4 });
  verify(p.evidence, g.taskEvents);
});
