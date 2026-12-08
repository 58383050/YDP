// 门槛统一入流全链集成（seq 623/635/636/638/639/1067；真库 + 真实 admission，单一准入无第二套）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';

test('636 全链：扫描期只存候选不成卡 → 扫描完毕统一待发布 → 相似度回执满足门槛后同一发布时点入流', async (t) => {
  const crawl = setupCrawl(t);
  const midScanSnapshots = [];
  const pairs = {
    findRecord: () => null,
    cover: async () => {
      // 扫描/检索进行中：本作候选已登记，且整库无任何 released 行（不提前成卡）
      midScanSnapshots.push(crawl.db.prepare("SELECT COUNT(*) AS n FROM crawl_work WHERE release_state IN ('released','partial_released')").get().n);
      return { ok: true };
    },
    similarity: async () => ({ ok: true }),
  };
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10), yRecord(11)],
    pairs,
  });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(task);
  assert.deepEqual(midScanSnapshots, [0, 0], '扫描/检索期间仅保存候选，无提前成卡');
  assert.equal(crawl.gates.releaseSet(round.id).length, 2, '同一发布时点入流');
  assert.equal(crawl.repository.getRound(round.id).status, 'closed', '无残留轮次正常关闭');
});

test('639 手动重扫运行中：同期增量新作品并入该重扫轮次，扫描完成达门槛后共同发布（不另立增量轮）', async (t) => {
  const crawl = setupCrawl(t);
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(30), yRecord(31)], // 重扫目录覆盖旧作（30 已在库→revisited）与同期新作（31）
  });
  // 前置：旧增量轮已完整关闭（作品 30 已收录）
  const oldRound = crawl.rounds.ensureStartupRound();
  const oldTask = crawl.scheduler.ensureTask({ roundId: oldRound.id, artistId: 2, scope: 'incremental' }).task;
  const oldEngine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u2', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(30)],
  });
  await oldEngine.executeTask(oldTask);
  assert.equal(crawl.repository.getRound(oldRound.id).status, 'closed');
  // 手动全量重扫执行：同期新作品 31 必须并入该重扫轮（单一轮次，共同发布）
  crawl.queue.submit(2);
  await engine.enqueueRescan();
  const rounds = crawl.db.prepare("SELECT * FROM crawl_round ORDER BY id").all();
  const rescanRound = rounds[rounds.length - 1];
  assert.equal(rescanRound.kind, 'full-rescan');
  const works = crawl.db.prepare('SELECT * FROM crawl_work WHERE round_id = ?').all(rescanRound.id);
  // 136/G-CAND-143：本轮真实检查过的作品都留在本轮登记里（旧作 revisited 也在其中），
  // 但已成功配对的旧作只记 checked，不重新进入本轮发布集合；它仍以首轮发布事实存在，
  // 瀑布流按作品身份跨轮去重，卡片不会重复。
  assert.equal(works.length, 2, '旧作 revisited 与新作都计入本轮检查事实');
  assert.equal(crawl.gates.releaseSet(rescanRound.id).length, 1, '扫描完成达门槛后发布本轮新作');
  const releasedWorks = new Set(crawl.repository.listRoundIds().flatMap(
    (roundId) => crawl.gates.releaseSet(roundId).map((row) => row.work_id),
  ));
  assert.equal(releasedWorks.size, 2, '旧作仍以首轮发布事实在流，跨轮去重后两件作品都可见');
  assert.equal(crawl.repository.getRescan(crawl.db.prepare('SELECT id FROM rescan_queue').get().id).status, 'done');
});

test('623 同画师一轮正在处理时发现的同期新图并入该轮候选（单一轮次内共同入待发布）', async (t) => {
  const crawl = setupCrawl(t);
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10), yRecord(11)],
  });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(task);
  const works = crawl.db.prepare('SELECT * FROM crawl_work WHERE round_id = ?').all(round.id);
  assert.equal(works.length, 2, '同轮发现的同期新图并入该轮候选');
  assert.equal(crawl.db.prepare('SELECT COUNT(*) AS n FROM crawl_round').get().n, 1, '不另立轮次');
});

test('635 服务器半区：入流时机遵守 GM-324/325 单一门槛；无人工排除/跳过相似度失败作品的接口（枚举 0 命中）', async (t) => {
  const crawl = setupCrawl(t);
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10)],
    pairs: { findRecord: () => null, cover: async () => ({ ok: true }), similarity: async () => ({ ok: false }) },
  });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(task);
  assert.equal(crawl.gates.releaseSet(round.id).length, 0, '失败项不入流（继续自动重试）');
  // 负向：crawl 域不存在任何排除/跳过/终止相似度失败作品的写路径（repository 导出枚举 0 命中）
  const hits = Object.keys(crawl.repository).filter((k) => /skip|exclude|terminate|abort|forceRelease/i.test(k));
  assert.deepEqual(hits, []);
  // 失败项继续自动重试、成功后入流：内容出现新版本（versioned）→ 重新配对 → 新回执过门槛
  const task2 = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const okEngine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10, { contentKey: 'ck-10-v2' })],
  });
  await okEngine.executeTask(task2.task);
  assert.equal(crawl.gates.releaseSet(round.id).length, 1, '重试成功后入流');
});

test('638 旧轮失败残留时新一轮独立开展并发布；旧轮残留继续合法重试、不谎报整轮完成', async (t) => {
  const crawl = setupCrawl(t);
  // 旧轮：作品 10 相似度持续失败 → 残留
  const failPairs = { findRecord: () => null, cover: async () => ({ ok: true }), similarity: async () => ({ ok: false }) };
  const oldRound = crawl.rounds.ensureStartupRound();
  const oldTask = crawl.scheduler.ensureTask({ roundId: oldRound.id, artistId: 1, scope: 'incremental' }).task;
  await createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10)],
    pairs: failPairs,
  }).executeTask(oldTask);
  assert.equal(crawl.repository.getRound(oldRound.id).status, 'settling', '旧轮留置（不谎报完成）');
  assert.equal(crawl.gates.pendingSet(oldRound.id).length, 1);
  // 新一轮（旧轮无进行中任务 → 分派 independent_new_round；确实划分＝调用方开新轮，
  // 旧轮残留继续合法重试、不等待旧轮恢复）
  const newRound = crawl.repository.createRound({ batchId: 'new-batch-638', kind: 'incremental', startedAt: crawl.clock() });
  assert.notEqual(newRound.id, oldRound.id);
  const newTask = crawl.scheduler.ensureTask({ roundId: newRound.id, artistId: 1, scope: 'incremental' }).task;
  await createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(20)],
  }).executeTask(newTask);
  assert.equal(crawl.gates.releaseSet(newRound.id).length, 1, '新一轮独立发布');
  assert.equal(crawl.repository.getRound(oldRound.id).status, 'settling', '旧轮残留继续合法重试');
  assert.equal(crawl.repository.getRound(newRound.id).status, 'closed', '新轮无残留正常关闭');
});

test('637/GM-325 跨轮回执同口径：R2 同作品重试成功兑现 R1 失败残留入流（复用判定与发布输入同为跨轮最新回执）', async (t) => {
  const crawl = setupCrawl(t);
  // R1：作品 10 相似度失败 → gate_pending 残留，R1 settling
  const r1 = crawl.rounds.ensureStartupRound();
  const t1 = crawl.scheduler.ensureTask({ roundId: r1.id, artistId: 1, scope: 'incremental' }).task;
  await createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10)],
    pairs: { cover: async () => ({ ok: true }), similarity: async () => ({ ok: false }) },
  }).executeTask(t1);
  assert.equal(crawl.gates.pendingSet(r1.id).length, 1, 'R1 失败残留');
  assert.equal(crawl.gates.releaseSet(r1.id).length, 0);
  // R2：独立新轮（调用方划分），同作品内容完全不变 → revisited；最新回执（R1）＝失败 → 不跳过 → 重试成功
  const r2 = crawl.repository.createRound({ batchId: 'r2-637-cross-round', kind: 'incremental', startedAt: crawl.clock() });
  const t2 = crawl.scheduler.ensureTask({ roundId: r2.id, artistId: 1, scope: 'incremental' }).task;
  await createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10)],
  }).executeTask(t2);
  // 跨轮兑现：R1 的残留按跨轮最新成功回执入流（发布输入与 engine 复用判定同口径，不只跳过不兑现）
  assert.equal(crawl.gates.releaseSet(r1.id).length, 1, 'R2 重试成功兑现 R1 残留入流');
  assert.equal(crawl.gates.releaseSet(r2.id).length, 1, 'R2 本轮照常入流');
  assert.equal(crawl.repository.getRound(r1.id).status, 'closed', 'R1 残留兑现后空闲关闭');
  assert.equal(crawl.repository.getRound(r2.id).status, 'closed');
});

test('1067 运行口径汇总（跟随 636—639 同一实现）：同批入流/失败重试/新轮独立/并入重扫轮 四行为可观察', async (t) => {
  const crawl = setupCrawl(t);
  // 同轮合格新图与历史补录统一待发布、达门槛同批入流；失败项重试（=636/637 已证，此处全链复核）
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (platform, uid) => (uid === 'u1' ? [yRecord(10, { resolution: null })] : [yRecord(20)]),
  });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'full_history' });
  await engine.executeTask(task);
  // 尺寸未确认的作品不进配对 → 无回执 → 不入流且留待发布（与 1038 一致）
  assert.equal(crawl.gates.releaseSet(round.id).length, 0);
  assert.equal(crawl.gates.pendingSet(round.id).length, 1);
  assert.equal(crawl.repository.getRound(round.id).status, 'settling', '部分未定不谎报整轮完成');
  // 重扫运行中并入重扫轮（=639 判定，单一实现 routeDiscovery）
  const rescan = crawl.rounds.openRescanRound();
  crawl.scheduler.ensureTask({ roundId: rescan.id, artistId: 1, scope: 'full_history' });
  assert.equal(crawl.gates.routeDiscovery({ artistId: 1 }).reason, 'merge_into_rescan');
  // 后续新轮独立（=638：该画师重扫任务进行中之外的场景）
  assert.equal(crawl.gates.routeDiscovery({ artistId: 2 }).reason, 'independent_new_round');
});

test('GM-325/638 三阶段反例：全轮关闭前置唯一（roundHasUnsettledTasks）——含 failed_retryable 任务的轮不得被跨轮成功回执关闭', async (t) => {
  const crawl = setupCrawl(t);
  let similarityOk = false;
  let fetchShouldFail = false;
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => {
      if (fetchShouldFail) throw new Error('fetch_down');
      return [yRecord(10)];
    },
    pairs: { findRecord: () => null, cover: async () => ({ ok: true }), similarity: async () => ({ ok: similarityOk }) },
  });

  // ① R1：作品 10 相似度失败 → R1 仍 settling、作品 10 留 gate_pending
  const r1 = crawl.rounds.ensureStartupRound();
  const t1 = crawl.scheduler.ensureTask({ roundId: r1.id, artistId: 1, scope: 'incremental' }).task;
  await engine.executeTask(t1);
  assert.equal(crawl.repository.getTask(t1.id).status, 'done', '① 扫描任务正常完成');
  assert.equal(crawl.repository.getRound(r1.id).status, 'settling', '① 相似度失败残留 → R1 不关闭');
  assert.equal(crawl.gates.pendingSet(r1.id).length, 1, '① 作品 10 留待发布集合');
  assert.equal(crawl.gates.pendingSet(r1.id)[0].release_state, 'gate_pending', '① 失败项 gate_pending');

  // ② R1 同画师重试任务取数失败（公开 API：ensureTask 建任务 + executeTask 取数失败路径）
  //    → 任务 failed_retryable，R1 不得 closed（失败由取数注入实现，不改状态）
  const t2 = crawl.scheduler.ensureTask({ roundId: r1.id, artistId: 1, scope: 'incremental' }).task;
  fetchShouldFail = true;
  await engine.executeTask(t2);
  assert.equal(crawl.repository.getTask(t2.id).status, 'failed_retryable', '② 取数失败置失败可重试（615）');
  assert.notEqual(crawl.repository.getRound(r1.id).status, 'closed', '② 含 failed_retryable 的轮不得关闭（GM-144）');

  // ③ R2 对同一未变作品重试成功（取数恢复、相似度通过）→ R1 残留跨轮兑现入流；
  //    但 R1 内仍有 failed_retryable → 仍不得 closed
  fetchShouldFail = false;
  similarityOk = true;
  const r2 = crawl.repository.createRound({ batchId: 'r2-gm325-638', kind: 'incremental', startedAt: crawl.clock() });
  const t3 = crawl.scheduler.ensureTask({ roundId: r2.id, artistId: 1, scope: 'incremental' }).task;
  await engine.executeTask(t3);
  assert.equal(crawl.gates.releaseSet(r1.id).length, 1, '③ R2 重试成功兑现 R1 残留入流（GM-325 同口径）');
  assert.equal(crawl.repository.getTask(t2.id).status, 'failed_retryable', '③ R1 重试任务仍未完成');
  assert.notEqual(crawl.repository.getRound(r1.id).status, 'closed', '③ R1 含 failed_retryable 仍不得关闭（GM-325/638 不谎报整轮完成）');
  assert.equal(crawl.repository.getRound(r2.id).status, 'closed', '③ R2 无未定任务正常关闭');

  // 待 t2 合法结束（615 自动重试 pass 经 runTasks 成功完成）后，R1 才 closed
  fetchShouldFail = false;
  await engine.runTasks();
  assert.equal(crawl.repository.getTask(t2.id).status, 'done', '重试 pass 合法完成');
  assert.equal(crawl.repository.getRound(r1.id).status, 'closed', '任务合法结束后 R1 才 closed');
});
