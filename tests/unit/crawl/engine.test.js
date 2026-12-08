// 执行编排判定（seq 620/621/1033/1038 + engine 出网守卫；1032 见 engine-egress 集成）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupCrawl, createTestEngine, yRecord } from './_crawl-fixture.js';

const CRAWL_SRC = fileURLToPath(new URL('../../../src/server/crawl', import.meta.url));

test('1033 封面缓存与相似度匹配逐对进行：执行序＋回执序（上一对拿到回执才取下一对）', async () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const order = [];
  const pairs = {
    findRecord: () => null,
    cover: async (ref) => { order.push(`cover:${ref.sourcePid}`); return { ok: true }; },
    similarity: async (ref) => { order.push(`sim:${ref.sourcePid}`); return { ok: true }; },
  };
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => (artistId === 1 ? [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }] : []),
    fetchRecords: async (platform) => (platform === 'Y' ? [yRecord(10), yRecord(11)] : []),
    pairs,
  });
  await engine.executeTask(task);
  assert.deepEqual(order, ['cover:10', 'sim:10', 'cover:11', 'sim:11'], '逐对串行：对 1 两步完成并拿到回执后才进对 2');
  const receipts = crawl.repository.listLatestPairReceipts();
  assert.equal(receipts.length, 2, '回执落账（1033 编排与回执落账）');
  assert.ok(receipts.every((r) => r.coverOk && r.similarityOk));
});

test('1033 旧作品已完成配对可复用：已有成功回执的记录跳过重算（复用判定＝最新回执成功），第二次运行被调方计算调用计数为 0', async () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  let coverCalls = 0;
  const pairs = {
    // 配对记录命中≠已成功：不单独构成跳过依据（E03：唯一成功表示＝最新回执 similarityOk）
    findRecord: (ref) => (ref.sourcePid === '10' ? { done: true } : null),
    cover: async () => { coverCalls += 1; return { ok: true }; },
    similarity: async () => ({ ok: true }),
  };
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10), yRecord(11)],
    pairs,
  });
  await engine.executeTask(task); // 首轮：两作品都配对并落成功回执
  assert.equal(coverCalls, 2, '首轮逐对配对');
  // 第二次运行（新任务同画师）：revisited ＋ 两作品均有成功回执 → 不重算不重投
  const again = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(again.task);
  assert.equal(coverCalls, 2, '第二次运行被调方计算调用计数为 0（D019-2）');
});

test('1038 确认作品真实尺寸并通过统一准入后才处理封面候选（未确认尺寸不进配对）', async () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const coverCalls = [];
  const pairs = {
    findRecord: () => null,
    cover: async (ref) => { coverCalls.push(ref.sourcePid); return { ok: true }; },
    similarity: async () => ({ ok: true }),
  };
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10), yRecord(11, { resolution: null })],
    pairs,
  });
  await engine.executeTask(task);
  assert.deepEqual(coverCalls, ['10'], '无真实尺寸的作品不处理封面候选/相似度');
  // 尺寸缺失作品不删除：仍按扫描期口径入候选集（随整轮扫描完毕统一进待发布集合）
  assert.equal(crawl.repository.listLatestPairReceipts().length, 1, '尺寸缺失作品无配对回执');
  assert.equal(crawl.gates.releaseSet(round.id).length, 1, '合格作品照常入流');
  assert.equal(crawl.gates.pendingSet(round.id).length, 1, '尺寸缺失作品留待发布集合（只存候选、不成卡）');
});

test('620 同画师作品入流必经 GM-324 门槛：相似度失败的作品不入流（引用 636 单一实现）', async () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10)],
    pairs: { findRecord: () => null, cover: async () => ({ ok: true }), similarity: async () => ({ ok: false }) },
  });
  await engine.executeTask(task);
  assert.deepEqual(crawl.gates.releaseSet(round.id), [], '未过门槛不入流');
  assert.equal(crawl.gates.pendingSet(round.id).length, 1);
});

test('621 异常中断的批次从合法持久化进度恢复：续跑不重抓已完成作品、失败隔离到他账号', async () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const paired = [];
  let account1Calls = 0;
  const records = [yRecord(10), yRecord(11), yRecord(12)];
  const pairs = {
    findRecord: () => null,
    cover: async (ref) => { paired.push(ref.sourcePid); return { ok: true }; },
    similarity: async () => ({ ok: true }),
  };
  let failNext = false;
  const engine = createTestEngine(crawl, {
    accountsOf: () => [
      { platform: 'Y', accountUid: 'u1', firstFullDone: 1 },
      { platform: 'Y', accountUid: 'u2', firstFullDone: 1 },
    ],
    fetchRecords: async (platform, uid) => {
      if (uid === 'u1') { account1Calls += 1; return records; }
      if (failNext) throw new Error('network_down');
      return [yRecord(20)];
    },
    pairs,
  });
  // 第一轮：账号 u1 完整处理完（进度落 {account:0,record:3}），u2 取数失败 → 任务失败可重试
  failNext = true;
  await engine.executeTask(task);
  assert.equal(crawl.repository.getTask(task.id).status, 'failed_retryable');
  const afterFirst = paired.length;
  assert.equal(afterFirst, 3);
  // 恢复（616/621）：回队重跑——u1 按持久化进度跳到记录 3 之后（不重配对），u2 成功收尾
  crawl.scheduler.recover();
  failNext = false;
  await engine.executeTask(crawl.repository.getTask(task.id));
  assert.equal(account1Calls, 2, '取数按账号进行（621 断言对象＝配对不重算：下断言）');
  assert.deepEqual(paired, ['10', '11', '12', '20'], 'u1 已配对作品不重算、u2 补齐收尾');
  assert.equal(crawl.repository.getTask(task.id).status, 'done');
});

test('637/GM-325 相似度失败的内容未变作品必须自动重试：revisited 仍进配对、成功后落回执入流；已成功配对不重算（D019-2）', async () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  let simCalls = 0;
  let failSim = true;
  const pairs = {
    findRecord: () => null,
    cover: async () => ({ ok: true }),
    similarity: async () => { simCalls += 1; return { ok: !failSim }; },
  };
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10)], // 内容完全不变（同一 contentKey → revisited）
    pairs,
  });
  await engine.executeTask(task); // 首次：相似度回执 ok:false → 不入流
  assert.equal(simCalls, 1);
  assert.equal(crawl.gates.releaseSet(round.id).length, 0, '首次失败不入流');
  // 第二轮处理：内容完全不变（revisited）→ 仍必须再次进入配对（不得因 revisited 提前跳过）
  const again = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  failSim = false;
  await engine.executeTask(again.task);
  assert.equal(simCalls, 2, '内容未变但配对未成功 → revisited 不跳过，重试进配对');
  assert.equal(crawl.gates.releaseSet(round.id).length, 1, '重试成功后落回执并入流');
  // 反例（D019-2 不重算）：已成功配对的记录再处理时 pairs.similarity 不得再被调用
  const third = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(third.task);
  assert.equal(simCalls, 2, '已成功配对的记录 revisited 不重算');
});

test('SUP-05/D019-3 一次 runTasks 内完成插队与接续：低档在作品边界让位 → 高档执行完 → 同一调用内低档按持久化进度续跑至 done', async () => {
  const crawl = setupCrawl(null, { isSelected: (artistId) => artistId === 1 });
  const round = crawl.rounds.ensureStartupRound();
  // 低档任务（画师 2 未勾选 → 档 3，先建先跑）
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'incremental' });
  const fetched = [];
  const paired = [];
  let highQueued = false;
  const pairs = {
    findRecord: () => null,
    cover: async (ref) => { paired.push(ref.sourcePid); return { ok: true }; },
    similarity: async () => ({ ok: true }),
  };
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (platform, uid) => {
      fetched.push(uid);
      if (uid === 'u2' && !highQueued) {
        // 低档取数时高档任务入队（勾选画师 1 → tier 1），下一作品边界触发让位
        highQueued = true;
        crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
      }
      return uid === 'u2' ? [yRecord(10), yRecord(11), yRecord(12)] : [yRecord(90)];
    },
    pairs,
  });
  await engine.runTasks(); // 唯一一次调用
  const low = crawl.db.prepare("SELECT * FROM crawl_task WHERE artist_id = 2").get();
  const high = crawl.db.prepare("SELECT * FROM crawl_task WHERE artist_id = 1").get();
  assert.equal(low.status, 'done', '让位任务在同一 runTasks 调用返回时为 done（而非 queued/yielding）');
  assert.equal(high.status, 'done', '高档任务插队执行完成');
  assert.deepEqual(fetched, ['u2', 'u1', 'u2'], '接续仍按账号取数（与 621 同语义），游标跳过已完成作品');
  assert.deepEqual(paired, ['90', '10', '11', '12'], '高档先完成，低档从让位边界接续且不重配对已完成作品');
  assert.equal(paired.filter((p) => p === '10').length, 1, '让位前未配对的作品不丢失、让位后不重复配对');
  const lowProgress = JSON.parse(crawl.repository.getTask(low.id).progress_json);
  assert.deepEqual(
    { account: lowProgress.account, record: lowProgress.record },
    { account: 0, record: 3 },
    '进度游标落在末尾',
  );
});

test('637/GM-325 配对记录存在但相似度失败的内容未变作品仍必须重试：记录命中不构成跳过、成功后落回执入流', async () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  let simCalls = 0;
  let failSim = true;
  const pairs = {
    findRecord: () => ({ done: true }), // 配对记录非空（曾配对）——但相似度未成功，不得据此跳过
    cover: async () => ({ ok: true }),
    similarity: async () => { simCalls += 1; return { ok: !failSim }; },
  };
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10)], // 内容完全不变
    pairs,
  });
  await engine.executeTask(task); // 首次：相似度回执 ok:false → 不入流
  assert.equal(simCalls, 1);
  assert.equal(crawl.gates.releaseSet(round.id).length, 0, '首次失败不入流');
  const again = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  failSim = false;
  await engine.executeTask(again.task); // revisited ＋ 最新回执失败 → 不因配对记录存在而短路
  assert.equal(simCalls, 2, '配对记录非空但未成功 → 不短路，重试进配对');
  assert.equal(crawl.gates.releaseSet(round.id).length, 1, '成功后落回执并入流');
});

test('SUP-05/D019-3 高档结束后立即接续让位任务：档3仍在排队时档2让位任务先于档3接续，非零游标续跑不重算', async () => {
  let selected = new Set([2]);
  const crawl = setupCrawl(null, { isSelected: (id) => selected.has(id) });
  const round = crawl.rounds.ensureStartupRound();
  // A：画师 2 创建时勾选 → 档1；随后取消勾选 → 调度判定降档 2（SUP-05 D019-1）
  const a = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'incremental' }).task;
  selected = new Set([1]); // 画师 2 取消勾选；画师 1 保持勾选（H 档 1）
  // C：画师 3 从未勾选 → 档3，先于插队排队
  const c = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 3, scope: 'incremental' }).task;
  const fetched = [];
  const paired = [];
  let highQueued = false;
  const pairs = {
    cover: async (ref) => { paired.push(`cover:${ref.sourcePid}`); return { ok: true }; },
    similarity: async (ref) => {
      if (ref.sourcePid === '10' && !highQueued) {
        highQueued = true;
        crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }); // H 档1 插队
      }
      paired.push(`sim:${ref.sourcePid}`);
      return { ok: true };
    },
  };
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (platform, uid) => {
      fetched.push(uid);
      return uid === 'u2' ? [yRecord(10), yRecord(11), yRecord(12)] : uid === 'u1' ? [yRecord(90)] : [yRecord(30)];
    },
    pairs,
  });
  await engine.runTasks(); // 唯一一次调用
  const A = crawl.repository.getTask(a.id);
  const H = crawl.db.prepare('SELECT * FROM crawl_task WHERE artist_id = 1').get();
  const C = crawl.repository.getTask(c.id);
  assert.equal(A.tier, 2, 'A 取消勾选后降档 2');
  assert.equal(A.status, 'done', '让位任务在同一 runTasks 调用返回时为 done');
  assert.equal(H.status, 'done', '高档插队执行完成');
  assert.equal(C.status, 'done', '档3随后完成（不得先于档2让位任务）');
  assert.deepEqual(
    paired,
    ['cover:10', 'sim:10', 'cover:90', 'sim:90', 'cover:11', 'sim:11', 'cover:12', 'sim:12', 'cover:30', 'sim:30'],
    '接续次序：A 首作品 → H → A 剩余作品（先于 C）→ C；不重配对已完成作品',
  );
  assert.deepEqual(fetched, ['u2', 'u1', 'u2', 'u3'], 'A 接续重取账号列表、游标跳过已完成作品（621 同语义）');
  const aProgress = JSON.parse(A.progress_json);
  assert.deepEqual(
    { account: aProgress.account, record: aProgress.record },
    { account: 0, record: 3 },
    '进度游标落在末尾',
  );
});

test('engine 出网守卫：crawl 域源码无直接网络原语，出网只经注入取数链（adapter→http-get 唯一通道）', () => {
  const files = fs.readdirSync(CRAWL_SRC).filter((f) => f.endsWith('.js'));
  assert.ok(files.length > 0, '扫描非空');
  const BANNED = /\bfetch\s*\(|undici|node:http|node:https|require\('http'\)|\bnet\.\w|dgram|ProxyAgent|new\s+Socket/;
  for (const f of files) {
    const text = fs.readFileSync(path.join(CRAWL_SRC, f), 'utf8');
    assert.equal(BANNED.test(text), false, `crawl/${f} 不得含直接网络原语（出网只经注入的取数链）`);
  }
});
