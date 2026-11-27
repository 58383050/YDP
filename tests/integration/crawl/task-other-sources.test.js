// 331/332/338：任务面（当前任务进度／最近一轮／更早历史）与成果页同一套「其他来源」判定与呈现。
// 判定唯一权威＝服务端 source-order（三主来源 Y/P/D 保留身份＋其余真实低频来源归统一父组）；
// UI 不再各自过滤。低频来源必须有真实记录才出现，无则不给空条目（334 同语义）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTaskFixture } from './_task-fixture.js';

// 真库播种：本任务所在轮真实登记 Y/K/Q 三种来源；更早一轮快照里同样有低频来源 K。
function seedOtherSources(f) {
  f.addArtist(1, '甲画师');
  const round = f.addRound({ batchId: 'b-other', startedAt: f.now() - 3000 });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'done' });
  for (const [source, workId] of [['Y', 11], ['K', 21], ['Q', 31]]) {
    f.addWork({ roundId: round.id, artistId: 1, source, workId });
  }
  f.repository.settleRoundWorks(round.id);
  const older = f.addRound({ batchId: 'b-other-old', startedAt: f.now() - 9000 });
  f.addTask({ roundId: older.id, artistId: 1, status: 'done', createdAt: f.now() - 9000 });
  f.repository.appendRoundStat({
    roundId: older.id,
    snapshot: {
      artists: {
        1: {
          sources: { Y: { checked: 2 }, K: { checked: 1 } },
          workCounts: { completeWorks: 1, partialWorks: 0 },
          newPages: 3,
        },
      },
    },
    now: f.now() - 8000,
  });
  return { task, older };
}

test('331 当前任务进度：真实低频来源 K/Q 不得被丢弃，三主卡保持身份', (t) => {
  const f = createTaskFixture(t);
  const { task } = seedOtherSources(f);
  const d = f.view.taskDetail(task.id);
  assert.deepEqual(d.sourceProgress.map((s) => s.key), ['Y', 'P', 'D', 'K', 'Q']);
  assert.deepEqual(d.sourceProgress.map((s) => s.main), [true, true, true, false, false]);
  // 低频来源的真实统计不被吞掉（K 本轮登记 1 件）。
  assert.equal(d.sourceProgress.find((s) => s.key === 'K').checked, 1);
});

test('332 最近一轮成果：低频来源归入统一其他来源组，不与三主卡混同', (t) => {
  const f = createTaskFixture(t);
  const { task } = seedOtherSources(f);
  const d = f.view.taskDetail(task.id);
  assert.deepEqual(d.lastRound.sources.map((s) => s.key), ['Y', 'P', 'D', 'K', 'Q']);
  assert.deepEqual(d.lastRound.sources.map((s) => s.main), [true, true, true, false, false]);
  assert.equal(d.lastRound.sources.find((s) => s.key === 'K').checked, 1);
});

test('332 更早抓取历史：每轮来源投影带 main 标记，低频来源同样归入其他组', (t) => {
  const f = createTaskFixture(t);
  const { task, older } = seedOtherSources(f);
  const d = f.view.taskDetail(task.id);
  const round = d.history.rounds.find((r) => r.roundId === older.id);
  const sources = round.snapshot.sources;
  assert.ok(Array.isArray(sources), '历史轮次来源须为带 main 的投影数组');
  assert.deepEqual(sources.map((s) => [s.key, s.main]), [['Y', true], ['K', false]]);
  assert.equal(sources[1].fields.checked, 1, '低频来源真实字段不丢');
});

test('334 无真实低频时不给空条目：只有主来源的任务三面都只含 Y/P/D', (t) => {
  const f = createTaskFixture(t);
  f.addArtist(1, '乙画师');
  const round = f.addRound({ batchId: 'b-main', startedAt: f.now() - 3000 });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'done' });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 11 });
  f.repository.settleRoundWorks(round.id);
  const d = f.view.taskDetail(task.id);
  assert.deepEqual(d.sourceProgress.map((s) => s.key), ['Y', 'P', 'D']);
  assert.equal(d.sourceProgress.every((s) => s.main), true);
  assert.deepEqual(d.lastRound.sources.map((s) => s.key), ['Y', 'P', 'D']);
});
