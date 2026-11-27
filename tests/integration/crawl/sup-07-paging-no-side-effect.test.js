// SUP-07/12/14/15（DECISION_LEDGER §2）：浏览动作不得产生后台副作用。
// 同夹具族（_task-fixture.js 真库＋真路由＋后台持久快照）但四项各自独立登记、各自带断言，
// 互不替代（D005-6、D007-5、D006-5、D008-5 四处各出现一次）。
// M4 的翻页/直达/返回/开合重置/切画师只改浏览表现：要么零后端调用，要么只重取同一只读 GET。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTaskFixture, snapshotSideEffects, NOW, HOUR } from './_task-fixture.js';
import {
  HISTORY_PAGE_SIZE, historyPageCount, historyPageRounds,
} from '../../../src/web/dashboard/task-state.js';

// 播种一份有真实轮次、任务、成果、事件的库；返回两个任务的 id（模拟切画师/切任务）。
function seed(t) {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲画师');
  f.addArtist(2, '乙画师');
  const r1 = f.addRound({ batchId: 'hist-1', startedAt: NOW - 9000 });
  const r2 = f.addRound({ batchId: 'hist-2', startedAt: NOW - 6000 });
  const cur = f.addRound({ batchId: 'cur', startedAt: NOW - 1000 });
  const a = f.addTask({ roundId: cur.id, artistId: 1, status: 'running', progress: { account: 0, record: 3 } });
  const b = f.addTask({ roundId: cur.id, artistId: 2, status: 'queued' });
  for (const r of [r1, r2]) f.addTask({ roundId: r.id, artistId: 1, status: 'done', completedAt: r.started_at + 10 });
  f.addWork({ roundId: cur.id, artistId: 1, source: 'Y', workId: 31 });
  f.addEvent({ taskId: a.id, ts: NOW - 500, kind: 'failure', detail: { reason: 'timeout', source: 'P' } });
  return { f, a, b };
}

// 244/249（SR-B03）：给 SUP-07/12/15 播种 45 条真实旧轮次（≥3 页），让「翻历史页」有真实数据；
// 与 seed 同形（真库＋真路由），只把旧轮次从 2 条扩到 45 条，不改任何产品面。
function seedMany(t) {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲画师');
  f.addArtist(2, '乙画师');
  for (let i = 0; i < 45; i += 1) {
    const r = f.addRound({ batchId: `hist-${i}`, startedAt: NOW - (100 + i) * 1000 });
    f.addTask({ roundId: r.id, artistId: 1, status: 'done', completedAt: r.started_at + 10 });
  }
  const cur = f.addRound({ batchId: 'cur', startedAt: NOW - 1000 });
  const a = f.addTask({ roundId: cur.id, artistId: 1, status: 'running', progress: { account: 0, record: 3 } });
  const b = f.addTask({ roundId: cur.id, artistId: 2, status: 'queued' });
  f.addWork({ roundId: cur.id, artistId: 1, source: 'Y', workId: 31 });
  f.addEvent({ taskId: a.id, ts: NOW - 500, kind: 'failure', detail: { reason: 'timeout', source: 'P' } });
  return { f, a, b };
}

// 一次「浏览动作」＝只读重取；never 发出任何写方法。
// flipPages：244/249 真的翻历史页——按纯函数逐页切 20 轮、页码直达第 3 页再往返第 1 页，
// 只消费同一只读 GET 下发的轮次数组，不改写后台数据（SUP-07 零副作用成立）。
async function browse(base, taskIds, cycles, label, { flipPages = false } = {}) {
  const reads = [];
  for (let i = 0; i < cycles; i += 1) {
    for (const id of taskIds) {
      const res = await fetch(`${base}/api/dashboard/tasks/${id}`, { method: 'GET' });
      assert.equal(res.status, 200, `${label} 第 ${i + 1} 轮重取`);
      const body = await res.json();
      reads.push(body);
      const rounds = body.history?.rounds ?? [];
      if (flipPages && rounds.length > 0) {
        assert.ok(historyPageCount(rounds) >= 3, `${label} 第 ${i + 1} 轮：需 ≥3 页真实历史数据`);
        const slices = [1, 3, 2, 1].map((p) => historyPageRounds(rounds, p));
        assert.equal(slices[0].length, HISTORY_PAGE_SIZE);
        assert.equal(historyPageRounds(rounds, 3).length, rounds.length - 2 * HISTORY_PAGE_SIZE, '末页＝真实剩余');
        assert.ok(slices.every((s) => s.length > 0), `${label}：页码直达/返回各页非空`);
        assert.deepEqual(
          [...historyPageRounds(rounds, 1), ...historyPageRounds(rounds, 2), ...historyPageRounds(rounds, 3)],
          rounds,
          `${label}：三页拼回＝原始轮次，客户端切页不丢不改不改序`,
        );
      }
    }
    const list = await fetch(`${base}/api/dashboard/tasks`, { method: 'GET' });
    assert.equal(list.status, 200);
    reads.push(await list.json());
  }
  return reads;
}

test('SUP-07 历史翻页/直达/返回：请求计数、任务状态、轮次成果、整轮汇总四不变，往返10次', async (t) => {
  const { f, a } = seedMany(t); // 45 轮 ≥3 页：真的翻历史页，不是只切任务/重复 GET
  const base = await f.startServer();
  const before = snapshotSideEffects(f.db);

  // 10 次 1↔3 页往返（每轮＝翻页 + 页码直达 + 返回，各一次只读重取；客户端切页零副作用）。
  const reads = await browse(base, [a.id, a.id, a.id], 10, 'SUP-07', { flipPages: true });
  const details = reads.filter((r) => r.task != null);
  const first = details[0];
  for (const d of details) {
    assert.equal(d.task.status, first.task.status, 'SUP-07：任务状态字段不变');
    assert.deepEqual(d.lastRound, first.lastRound, 'SUP-07：既有轮次成果与整轮汇总不变');
    assert.equal(d.history.rounds.length, first.history.rounds.length, 'SUP-07：不添加不存在的旧轮次');
    assert.equal(d.history.confirmedEmpty, first.history.confirmedEmpty);
  }
  assert.equal(snapshotSideEffects(f.db), before, 'SUP-07：抓取/下载/探活计数不增、任务状态/成果/轮次全表逐项不变');
  // 负向：dashboard 面无写路由可作为「重复抓取」入口。
  assert.deepEqual(f.routes.filter((r) => r.path.startsWith('/api/dashboard') && r.method !== 'GET'), []);
});

test('SUP-12 页码切换/开合重置重复5次：抓取/下载/探活计数、后台任务、身份、成果统计四组不变', async (t) => {
  const { f, a } = seedMany(t);
  const base = await f.startServer();
  const before = snapshotSideEffects(f.db);
  const taskBefore = f.repository.getTask(a.id);

  const reads = await browse(base, [a.id, a.id], 5, 'SUP-12', { flipPages: true });
  const details = reads.filter((r) => r.task != null);
  for (const d of details) {
    assert.equal(d.task.id, a.id, 'SUP-12：任务 ID 不变');
    assert.equal(d.task.artistId, 1, 'SUP-12：画师 ID 不变');
    assert.equal(d.task.roundId, taskBefore.round_id, 'SUP-12：轮次归属不变');
    assert.deepEqual(d.task.progress, { account: 0, record: 3 }, 'SUP-12：后台任务进度不变');
    assert.deepEqual(d.history.rounds, details[0].history.rounds, 'SUP-12：历史成果与统计不变');
  }
  const taskAfter = f.repository.getTask(a.id);
  assert.equal(taskAfter.status, taskBefore.status, 'SUP-12：后台任务状态不变');
  assert.equal(taskAfter.created_at, taskBefore.created_at, 'SUP-12：后台任务开始时间不变');
  assert.equal(snapshotSideEffects(f.db), before, 'SUP-12：不重置后台任务、不额外触发抓取/下载/网络探测');
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM port_observation').get().n, 0, 'SUP-12：网络探测/探活次数不增');
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM rescan_queue').get().n, 0, 'SUP-12：不新增后台重扫任务');
});

test('SUP-14 切画师/任务：计数不增、任务快照逐项相等、旧轮次不因切换被改写', async (t) => {
  const { f, a, b } = seed(t);
  const base = await f.startServer();
  const before = snapshotSideEffects(f.db);
  const snapA = f.repository.getTask(a.id);
  const snapB = f.repository.getTask(b.id);

  // 切换真实画师/任务：A→B→A→B（各次只读重取），旧轮次展开状态由 UI 收起（329/343），后端零改动。
  const reads = await browse(base, [a.id, b.id, a.id, b.id], 3, 'SUP-14');
  const details = reads.filter((r) => r.task != null);
  for (const d of details) {
    assert.ok([a.id, b.id].includes(d.task.id), 'SUP-14：详情只绑定当前真实任务 ID');
    const snap = d.task.id === a.id ? snapA : snapB;
    assert.equal(d.task.status, snap.status, 'SUP-14：任务执行状态不变');
    assert.equal(d.task.artistId, snap.artist_id, 'SUP-14：身份不变');
    assert.equal(d.task.roundId, snap.round_id, 'SUP-14：轮次不变');
  }
  assert.equal(snapshotSideEffects(f.db), before, 'SUP-14：不重置抓取成果、不改变任务执行、不触发抓取/下载/网络探测');
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM crawl_round').get().n, 3, 'SUP-14：轮次数量不变');
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM crawl_round_stat').get().n, 0, 'SUP-14：不改写历史统计');
});

test('SUP-15 切页/切画师前后后台任务快照逐项不变（与 SUP-12/14 各自独立断言）', async (t) => {
  const { f, a, b } = seedMany(t);
  const base = await f.startServer();
  const taskSnapshot = () => f.db.prepare(
    'SELECT id, progress_json, status, created_at, updated_at FROM crawl_task ORDER BY id',
  ).all();
  const beforeTasks = taskSnapshot();
  const beforeAll = snapshotSideEffects(f.db);

  await browse(base, [a.id, b.id], 4, 'SUP-15', { flipPages: true });
  // 正常调度推进在本用例不存在（无 engine 驱动）；任何新增/重置/状态变化都属浏览动作副作用。
  assert.deepEqual(taskSnapshot(), beforeTasks, 'SUP-15：任务 ID 列表、进度、状态、开始时间、最近更新时间逐项相等');
  const afterAll = snapshotSideEffects(f.db);
  assert.equal(afterAll, beforeAll, 'SUP-15：历史持久数据、来源事实、可信统计与后台任务全表不变');
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM crawl_task').get().n, beforeTasks.length, 'SUP-15：不新增任务');
  assert.ok(afterAll.includes('"crawl_task"'), 'SUP-15：快照覆盖后台任务表');
});
