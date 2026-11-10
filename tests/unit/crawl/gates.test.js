// 门槛与统一入流——seq 620/623/636/637/638/639/1067 的判定层用例（crawl/gates.js 唯一权威）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from './_crawl-fixture.js';

function seedWork(crawl, roundId, artistId, pid, workId) {
  return crawl.gates.submitCandidate({ roundId, source: 'Y', workId, artistId });
}

test('636 扫描/检索期间仅保存候选，不提前入流（负向：发布集合 0 命中）', () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  seedWork(crawl, round.id, 1, 10, 101);
  assert.equal(crawl.gates.pendingSet(round.id).length, 1);
  assert.equal(crawl.gates.releaseSet(round.id).length, 0, '扫描期不入流');
  assert.equal(crawl.gates.pendingSet(round.id)[0].release_state, 'candidate');
});

test('636 扫描完毕统一入待发布集合，相似度回执满足门槛后同一发布时点入流', () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const task = crawl.repository.createTask({ roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: crawl.clock() });
  const w1 = seedWork(crawl, round.id, 1, 10, 101);
  const w2 = seedWork(crawl, round.id, 1, 11, 102);
  // 逐对回执落账（engine 产出；此处直录同一事实）
  for (const [w, pid] of [[w1, '10'], [w2, '11']]) {
    crawl.repository.appendTaskEvent({
      taskId: task.id, ts: crawl.clock(), kind: 'pair',
      detail: { workId: w.work_id, source: 'Y', sourcePid: pid, coverOk: true, similarityOk: true },
    });
  }
  crawl.gates.markScanComplete(round.id);
  assert.equal(crawl.repository.getRound(round.id).status, 'settling');
  assert.equal(crawl.gates.pendingSet(round.id)[0].release_state, 'gate_pending', '待发布集合统一');
  const r = crawl.gates.applySimilarity(round.id);
  assert.equal(r.released.length, 2, '同一发布时点入流');
  assert.equal(crawl.gates.releaseSet(round.id).length, 2);
  assert.equal(crawl.gates.pendingSet(round.id).length, 0);
});

test('620/636 未过 GM-324 必要相似度门槛不入流（release 集合 0 命中，失败项继续待发布）', () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const task = crawl.repository.createTask({ roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: crawl.clock() });
  const w = seedWork(crawl, round.id, 1, 10, 101);
  crawl.repository.appendTaskEvent({
    taskId: task.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: w.work_id, source: 'Y', sourcePid: '10', coverOk: true, similarityOk: false },
  });
  crawl.gates.markScanComplete(round.id);
  const r = crawl.gates.applySimilarity(round.id);
  assert.deepEqual(r.released, [], '未过门槛不入流');
  assert.equal(crawl.gates.releaseSet(round.id).length, 0);
  assert.equal(crawl.gates.pendingSet(round.id).length, 1, '失败项留在待发布集合继续自动重试');
});

test('637 部分发布例外：相似度失败残留时成功部分先行发布（partial_released），部分发布不算整轮完成', () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const task = crawl.repository.createTask({ roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: crawl.clock() });
  const w1 = seedWork(crawl, round.id, 1, 10, 101);
  const w2 = seedWork(crawl, round.id, 1, 11, 102);
  crawl.repository.appendTaskEvent({
    taskId: task.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: w1.work_id, source: 'Y', sourcePid: '10', coverOk: true, similarityOk: true },
  });
  crawl.repository.appendTaskEvent({
    taskId: task.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: w2.work_id, source: 'Y', sourcePid: '11', coverOk: true, similarityOk: false },
  });
  crawl.gates.markScanComplete(round.id);
  crawl.gates.applySimilarity(round.id);
  const states = Object.fromEntries(
    crawl.repository.listWorksByState(round.id, ['released', 'partial_released', 'gate_pending']).map((w) => [w.work_id, w.release_state]),
  );
  assert.equal(states[101], 'partial_released', '成功部分作同一成功部分先行发布');
  assert.equal(states[102], 'gate_pending', '未成功项继续自动重试、成功后入流');
  assert.equal(crawl.repository.getRound(round.id).status, 'settling', '部分发布不算整轮检索完成（轮不关闭）');
  assert.equal(crawl.rounds.closeIfIdle(round.id), false, '有残留不关闭——不谎报整轮完成（638）');
});

test('637 前置：本轮历史重扫未扫描完毕（轮未 settling）任何行都不入流', () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  seedWork(crawl, round.id, 1, 10, 101);
  // 未 markScanComplete：候选期直接回执也不入流
  const r = crawl.gates.applySimilarity(round.id);
  assert.deepEqual(r.released, []);
  assert.equal(crawl.gates.releaseSet(round.id).length, 0);
});

test('623 同画师一轮正在处理时发现的同期新图并入该轮（分派 merge_current）', () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 3, scope: 'incremental' });
  const d = crawl.gates.routeDiscovery({ artistId: 3 });
  assert.equal(d.reason, 'merge_current');
  assert.equal(d.roundId, round.id, '并入正在处理的该轮');
});

test('639 手动历史重扫运行中同期增量新作品并入该重扫轮（不得误用 GM-326 拆开本轮）', () => {
  const crawl = setupCrawl(null);
  const rescanRound = crawl.rounds.openRescanRound();
  crawl.scheduler.ensureTask({ roundId: rescanRound.id, artistId: 4, scope: 'full_history' });
  const d = crawl.gates.routeDiscovery({ artistId: 4 });
  assert.equal(d.reason, 'merge_into_rescan');
  assert.equal(d.roundId, rescanRound.id, '并入重扫轮，待扫描完成达门槛后共同发布');
});

test('638 旧轮存在失败残留时，新一轮作品独立开展检索与发布，不等待旧轮恢复', () => {
  const crawl = setupCrawl(null);
  // 旧轮：残留 gate_pending（相似度失败持续重试中）
  const oldRound = crawl.rounds.ensureStartupRound();
  const oldTask = crawl.repository.createTask({ roundId: oldRound.id, artistId: 5, tier: 1, scope: 'incremental', now: crawl.clock() });
  const oldWork = seedWork(crawl, oldRound.id, 5, 10, 101);
  crawl.repository.appendTaskEvent({
    taskId: oldTask.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: oldWork.work_id, source: 'Y', sourcePid: '10', coverOk: true, similarityOk: false },
  });
  crawl.gates.markScanComplete(oldRound.id);
  crawl.gates.applySimilarity(oldRound.id);
  crawl.repository.updateTask(oldTask.id, { status: 'done' }); // 旧轮扫描完毕，仅剩残留
  assert.equal(crawl.gates.pendingSet(oldRound.id).length, 1, '旧轮残留');
  // 新一轮（旧轮任务已终态、无进行中任务 → 分派为独立新轮；确实划分由调用方开新轮——
  // 分派判定 above 已断言 independent_new_round，此处按判定结果开新轮）
  assert.equal(crawl.gates.routeDiscovery({ artistId: 5 }).reason, 'independent_new_round');
  const newRound = crawl.repository.createRound({ batchId: 'new-batch-638', kind: 'incremental', startedAt: crawl.clock() });
  assert.notEqual(newRound.id, oldRound.id, '确实划分为新一轮');
  const newTask = crawl.repository.createTask({ roundId: newRound.id, artistId: 5, tier: 1, scope: 'incremental', now: crawl.clock() });
  const newWork = seedWork(crawl, newRound.id, 5, 20, 201);
  crawl.repository.appendTaskEvent({
    taskId: newTask.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: newWork.work_id, source: 'Y', sourcePid: '20', coverOk: true, similarityOk: true },
  });
  crawl.gates.markScanComplete(newRound.id);
  const r = crawl.gates.applySimilarity(newRound.id);
  assert.equal(r.released.length, 1, '新轮独立发布，不等待旧轮恢复');
  assert.equal(crawl.gates.pendingSet(oldRound.id).length, 1, '旧轮残留继续合法重试、不被吞并');
  assert.equal(crawl.repository.getRound(oldRound.id).status, 'settling', '旧轮不谎报整轮完成');
  crawl.repository.updateTask(newTask.id, { status: 'done' });
  assert.equal(crawl.rounds.closeIfIdle(newRound.id), true, '新轮无残留可关闭');
  assert.equal(crawl.repository.getRound(newRound.id).status, 'closed');
});

test('1067 运行口径汇总：同轮同批入流/少数失败先发持续重试/后续新轮独立/并入重扫轮（跟随 636—639 同一实现）', () => {
  const crawl = setupCrawl(null);
  // 同轮合格新图与历史补录统一入待发布、达门槛同批入流（=636）
  const round = crawl.rounds.ensureStartupRound();
  const task = crawl.repository.createTask({ roundId: round.id, artistId: 9, tier: 1, scope: 'full_history', now: crawl.clock() });
  const w1 = seedWork(crawl, round.id, 9, 10, 101);
  const w2 = seedWork(crawl, round.id, 9, 11, 102);
  crawl.repository.appendTaskEvent({
    taskId: task.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: w1.work_id, source: 'Y', sourcePid: '10', coverOk: true, similarityOk: true },
  });
  crawl.repository.appendTaskEvent({
    taskId: task.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: w2.work_id, source: 'Y', sourcePid: '11', coverOk: true, similarityOk: false },
  });
  crawl.gates.markScanComplete(round.id);
  crawl.gates.applySimilarity(round.id);
  assert.equal(crawl.gates.releaseSet(round.id).length, 1, '同批入流（少数失败先发=637 partial）');
  assert.equal(crawl.gates.pendingSet(round.id).length, 1, '失败持续重试');
  crawl.repository.updateTask(task.id, { status: 'done' }); // 扫描完毕后旧轮仅剩残留
  // 后续新轮独立 + 重扫运行中并入重扫轮（=638/639，判定单一实现在 routeDiscovery）
  assert.equal(crawl.gates.routeDiscovery({ artistId: 9 }).reason, 'independent_new_round');
  const rescan = crawl.rounds.openRescanRound();
  crawl.scheduler.ensureTask({ roundId: rescan.id, artistId: 9, scope: 'full_history' });
  assert.equal(crawl.gates.routeDiscovery({ artistId: 9 }).reason, 'merge_into_rescan');
});
