// 统计与结算集成（seq 205/207/210/248/259/320/435 服务半区；真库真路由链，非 mock）。
// 页事实经真实准入链（admission → work_version）建立；跨域只读走 platform/works/versions
// 既有查询函数（crawl → platform 只读，方案 §3.1）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

let n = 1700000000000;
const clock = () => (n += 1);

function setup(t, { file } = {}) {
  const db = file ? openDatabase(file) : openDatabase(':memory:');
  migrate(db);
  const repository = createCrawlRepository(db);
  const listVersions = createVersions(db).listByWork;
  const rounds = createRounds({ repository, clock, listVersions });
  const scheduler = createScheduler({ repository, isSelected: () => true, clock });
  const gates = createGates({ repository, clock });
  const settlement = createSettlement({ repository, listVersions });
  const counters = createCounters({ repository, settlement });
  const admission = createAdmission(db);
  if (t?.after) t.after(() => {
    // 248 重启用例会在用例内先行 close 同一文件句柄；已关闭的句柄再 close 会抛错，跳过即可。
    try { db.close(); } catch { /* 已关闭 */ }
  });
  return { db, repository, rounds, scheduler, gates, settlement, counters, admission };
}

// P 多页 PID 记录（admission 真实准入 → work + work_source + 逐页 work_version 行）。
function pRecord(pid, contents) {
  return {
    source: 'P',
    sourcePid: String(pid),
    originUrl: `https://www.pixiv.net/artworks/${pid}`,
    pages: contents.map((ck, i) => ({ contentKey: ck ?? `missing-${pid}-${i}`, resolution: '800x600' })),
  };
}

// 登记候选并发布（真实链：submitCandidate → 终态任务 → markScanComplete → pair 回执 →
// applySimilarity）。pair 回执需合法任务 id（FK 强制），任务落终态不阻断轮次关闭。
function recordAndRelease({ repository, gates, scheduler }, round, admitted, artistId = 7) {
  gates.submitCandidate({ roundId: round.id, source: admitted.source, workId: admitted.workId, artistId });
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  scheduler.complete(task.id);
  gates.markScanComplete(round.id);
  repository.appendTaskEvent({
    taskId: task.id,
    ts: clock(),
    kind: 'pair',
    detail: { workId: admitted.workId, source: admitted.source, sourcePid: admitted.sourcePid, coverOk: true, similarityOk: true },
  });
  gates.applySimilarity(round.id);
}

// E3 整改（一审 r1 Q2）：生产组合根（main.js）与 integration 用同一装配路径——
// createVersions(db).listByWork 注入 createRounds；settlement 无 typeof 回退分支，
// P 来源页事实直接实测：P 版本行经真实 admission 链在册即 totalKnown=true。
test('E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true', (t) => {
  const c = setup(t);
  const round = c.rounds.ensureStartupRound();
  const admitted = c.admission.admitSourceRecord(pRecord(300, ['a', 'b']), { now: clock() });
  const facts = c.settlement.workFacts(
    [{ work_id: admitted.workId, source: 'P', round_id: round.id }],
    round,
  );
  assert.equal(facts.totalKnown, true, 'pages_response 枚举行集＝应收录页全集（无未接线回退）');
  assert.deepEqual(facts.pages.map((p) => p.page), ['p0', 'p1']);
  assert.deepEqual(facts.pages.map((p) => p.state), ['new', 'new']);
});

test('210 P 来源单 PID 本轮处理结束后才把该 PID 成果计入本轮统计：待结算行不入 roundMetrics，待结算数如实呈现不以 0 代', (t) => {
  const c = setup(t);
  const round = c.rounds.ensureStartupRound();
  const admitted = c.admission.admitSourceRecord(pRecord(100, ['a', 'b']), { now: clock() });
  // 候选/发布后仍未结算（结算位＝轮次处理结束）：进行中 PID 的成果不入汇总。
  recordAndRelease(c, round, { source: 'P', workId: admitted.workId, sourcePid: '100' });
  const mid = c.counters.roundMetrics(round.id);
  assert.deepEqual(mid.sources, {}, '进行中 PID 成果不在汇总（发布≠结算）');
  assert.deepEqual(mid.pendingCounts, { P: 1 }, '待结算数如实呈现');
  assert.equal(mid.summaryFinal, false, '汇总未定稿，不误作真实 0');
  // 结束（唯一结算位＝轮次可信终止关闭）：按当时真实已入库页更新汇总。
  assert.equal(c.rounds.closeIfIdle(round.id), true, '不阻止/延迟/回滚实际收录，仅约束汇总时机');
  const final = c.counters.roundMetrics(round.id);
  assert.equal(final.sources.P.checked, 1);
  assert.deepEqual(final.pendingCounts, {});
  assert.equal(final.summaryFinal, true);
});

test('259 可自动恢复重试期间该 PID 成果暂保持待结算：任务可重试时轮不关闭、不入汇总、不以等待推定失败终止', (t) => {
  const c = setup(t);
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 5, scope: 'incremental' });
  c.scheduler.claimNext();
  const admitted = c.admission.admitSourceRecord(pRecord(200, ['a']), { now: clock() });
  c.gates.submitCandidate({ roundId: round.id, source: 'P', workId: admitted.workId, artistId: 5 });
  c.scheduler.failRetryable(c.repository.getTask(task.id), 'network'); // 可恢复错误 → failed_retryable
  assert.equal(c.rounds.closeIfIdle(round.id), false, '存在可恢复重试的轮不得关闭（不谎报终态）');
  const work = c.repository.listWorksByRound(round.id)[0];
  assert.equal(work.settlement, 'pending_settle', '可恢复期暂不结算');
  const mid = c.counters.roundMetrics(round.id);
  assert.deepEqual(mid.sources, {}, '未结算成果不入本轮结果汇总');
  assert.deepEqual(mid.pendingCounts, { P: 1 });
});

test('259 有可信终止事实后按实际已收录页结算：pagesPending 未取得页不计新增，页全集未知如实标注', (t) => {
  const c = setup(t);
  const round = c.rounds.ensureStartupRound();
  // PID A：5 页全部真实取得并准入。
  const okPid = c.admission.admitSourceRecord(pRecord(300, ['a', 'b', 'c', 'd', 'e']), { now: clock() });
  recordAndRelease(c, round, { source: 'P', workId: okPid.workId, sourcePid: '300' });
  // PID B：页取数失败待定（pagesPending 语义）——准入只落 work/work_source，无版本行。
  const pendingPid = c.admission.admitSourceRecord(
    { source: 'P', sourcePid: '301', originUrl: 'https://www.pixiv.net/artworks/301', pagesPending: true },
    { now: clock() },
  );
  recordAndRelease(c, round, { source: 'P', workId: pendingPid.workId, sourcePid: '301' });
  assert.equal(c.rounds.closeIfIdle(round.id), true);
  const [stat] = c.repository.listRoundStats(round.id);
  assert.equal(stat.snapshot.sources.P.checked, 2, '检查数＝本轮登记的不同 PID');
  assert.equal(stat.snapshot.newPages, null, '页全集含未知项 → 页合计如实未知，不以 0 代');
  assert.equal(stat.snapshot.sources.P.newPages, 5, '来源侧页计数只含可核实的真实新增页');
  assert.deepEqual(
    stat.snapshot.unknown.map((u) => u.workId),
    [pendingPid.workId],
    '未完成核查或收录的 PID 逐条列明（207 当轮未完成项）',
  );
  assert.deepEqual(
    stat.snapshot.workCounts,
    { completeWorks: null, partialWorks: null },
    '存在不可核实 PID → 完整/部分作品数一并不拿子集整数冒充（E6）',
  );
});

test('207/259-3 各轮真实统计快照独立保留、不将后续补齐追溯改写为前轮；后续补抓只计真正新增', (t) => {
  const c = setup(t);
  const round1 = c.rounds.ensureStartupRound();
  const first = c.admission.admitSourceRecord(pRecord(400, ['a', 'b']), { now: clock() });
  recordAndRelease(c, round1, { source: 'P', workId: first.workId, sourcePid: '400' });
  assert.equal(c.rounds.closeIfIdle(round1.id), true);
  const [snap1] = c.repository.listRoundStats(round1.id);
  assert.equal(snap1.snapshot.sources.P.newPages, 2);
  assert.deepEqual(snap1.snapshot.workCounts, { completeWorks: 1, partialWorks: 0 });

  // 第二轮：同 PID 合法补录 p1 的新版本（602 versioned 真实新增 1 页）；同 PID 身份不虚构第二个作品。
  const round2 = c.rounds.openRescanRound();
  const revised = c.admission.admitSourceRecord(pRecord(400, ['a2', 'b']), { now: clock() });
  assert.equal(revised.result, 'versioned');
  recordAndRelease(c, round2, { source: 'P', workId: revised.workId, sourcePid: '400' });
  assert.equal(revised.workId, first.workId, '相同 PID 跨轮不虚增为两个不同作品身份');
  assert.equal(c.rounds.closeIfIdle(round2.id), true);
  const stats1 = c.repository.listRoundStats(round1.id);
  const stats2 = c.repository.listRoundStats(round2.id);
  assert.equal(stats1.length, 1, '第一轮快照一份');
  assert.equal(stats2.length, 1, '第二轮快照一份（各轮独立）');
  assert.equal(stats1[0].snapshot.sources.P.newPages, 2, '第一轮快照保持当时状态（不追溯改写）');
  assert.equal(stats2[0].snapshot.sources.P.newPages, 1, '当轮只计第二轮真实新增的 1 页');
  assert.equal(stats2[0].snapshot.sources.P.retained, 0, '已收录 PID 不重复算本轮新增作品');
  // 当前 PID 收录完整状态与历史分开展示：批次口径给当前态。
  // 页合计按页身份去重（p0 第二轮是同页新版本，不与第一轮重复相加）：p0＋p1＝2 页。
  const batch = c.counters.batchMetrics(c.repository.getRound(round1.id).batch_id);
  assert.deepEqual(batch.kpis, { newPages: 2, completeWorks: 1, partialWorks: 0 });
});

test('248 汇总按同一可靠身份抓取批次去重累计：中途重启续跑后成果仍归同批次，不丢不双计', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b04-m2-'));
  const file = path.join(dir, 'crawl.db');
  // 第一次运行：批次内登记 1 个 Y 作品（发布链完整，未关闭轮次）。
  const c1 = setup(t, { file });
  const round1 = c1.rounds.ensureStartupRound();
  const y1 = c1.admission.admitSourceRecord(
    { source: 'Y', sourcePid: '501', contentKey: 'ck-501', resolution: '800x600', originUrl: 'https://yande.re/post/show/501' },
    { now: clock() },
  );
  recordAndRelease(c1, round1, { source: 'Y', workId: y1.workId, sourcePid: '501' });
  c1.db.close();
  // 重启：批次身份延续（同 batch_id 续跑），后续可信成果归同一批次。
  const c2 = setup(t, { file });
  const round2 = c2.rounds.ensureStartupRound();
  assert.equal(round2.batch_id, round1.batch_id, '批次身份跨重启延续');
  assert.equal(round2.id, round1.id, '复用未关闭轮次（不新建批次）');
  const y2 = c2.admission.admitSourceRecord(
    { source: 'Y', sourcePid: '502', contentKey: 'ck-502', resolution: '800x600', originUrl: 'https://yande.re/post/show/502' },
    { now: clock() },
  );
  recordAndRelease(c2, round2, { source: 'Y', workId: y2.workId, sourcePid: '502' });
  assert.equal(c2.rounds.closeIfIdle(round2.id), true);
  const batch = c2.counters.batchMetrics(round2.batch_id);
  // 跨重启同批次：两作品去重累计（不丢不双计），页合计 2。
  assert.equal(batch.sources.Y.checked, 2);
  assert.equal(batch.sources.Y.retained, 2);
  assert.deepEqual(batch.kpis, { newPages: 2, completeWorks: 2, partialWorks: 0 });
  // 清理钩子最后登记（先关库句柄再删目录，Windows 句柄释放有时延）。
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
});

test('248 昨天已结束的其它真实批次不混入当前批次；不凭空生成批次身份', (t) => {
  const c = setup(t);
  // 批次 A：登记 work W1 并关闭（已结束的真实批次）。
  const roundA = c.rounds.ensureStartupRound();
  const w1 = c.admission.admitSourceRecord(
    { source: 'Y', sourcePid: '601', contentKey: 'ck-601', resolution: '800x600', originUrl: 'https://yande.re/post/show/601' },
    { now: clock() },
  );
  recordAndRelease(c, roundA, { source: 'Y', workId: w1.workId, sourcePid: '601' });
  assert.equal(c.rounds.closeIfIdle(roundA.id), true);
  const batchA = c.repository.getRound(roundA.id).batch_id;
  // 批次 B（新轮＝新批次身份，只取自 crawl_round 行）：W1 再次登记（先前已入库）＋新作品 W2。
  const roundB = c.rounds.openRescanRound();
  const w2 = c.admission.admitSourceRecord(
    { source: 'Y', sourcePid: '602', contentKey: 'ck-602', resolution: '800x600', originUrl: 'https://yande.re/post/show/602' },
    { now: clock() },
  );
  recordAndRelease(c, roundB, { source: 'Y', workId: w1.workId, sourcePid: '601' });
  recordAndRelease(c, roundB, { source: 'Y', workId: w2.workId, sourcePid: '602' });
  assert.equal(c.rounds.closeIfIdle(roundB.id), true);
  const batchB = c.repository.getRound(roundB.id).batch_id;
  assert.notEqual(batchA, batchB);
  const batch = c.counters.batchMetrics(batchB);
  assert.deepEqual(
    batch.roundIds,
    [roundB.id],
    '批次范围只由 batch_id 行推出（不凭空生成、不混入他批轮次）',
  );
  assert.equal(batch.sources.Y.checked, 2, 'W1 本轮确已检查，计入检查数');
  assert.equal(batch.sources.Y.retained, 1, '先前批次已入库的 W1 不算本轮新增');
  assert.deepEqual(batch.kpis, { newPages: 1, completeWorks: 1, partialWorks: 0 }, '只有真正新增的 W2 计入');
  // 批次 A 的汇总仍是自己的事实（不互相渗透）。
  const batchAMetrics = c.counters.batchMetrics(batchA);
  assert.equal(batchAMetrics.sources.Y.retained, 1);
});

test('320 整轮可信抓取汇总：全部可核实指标直出、跨源作品数按 work.id 去重、未知不以 0 代', (t) => {
  const c = setup(t);
  const round = c.rounds.ensureStartupRound();
  // P 多页 PID（5 页）＋ Y 作品经 md5 对碰归并到该 PID 的 p2 页（跨源同一 work 身份）。
  const pid = c.admission.admitSourceRecord(pRecord(700, ['ka', 'kb', 'kc', 'kd', 'ke']), { now: clock() });
  recordAndRelease(c, round, { source: 'P', workId: pid.workId, sourcePid: '700' });
  const yMerged = c.admission.admitSourceRecord(
    { source: 'Y', sourcePid: '701', contentKey: 'kc', resolution: '800x600', originUrl: 'https://yande.re/post/show/701' },
    { now: clock() },
  );
  assert.equal(yMerged.workId, pid.workId, '跨源归并到同一 work');
  recordAndRelease(c, round, { source: 'Y', workId: yMerged.workId, sourcePid: '701' });
  assert.equal(c.rounds.closeIfIdle(round.id), true);
  const [stat] = c.repository.listRoundStats(round.id);
  // 每来源计数分别报告（320：跨源不可直接合计的作品数不冒充）：
  assert.equal(stat.snapshot.sources.P.checked, 1);
  assert.equal(stat.snapshot.sources.Y.checked, 1);
  // G-CAND-212：Y 的 md5_equal 行是 admission 写入的跨来源归同证据（p2 与 P 的 p2 同页），
  // 该页判「已重复」、归 P 多页源的权威页号，不再冒充任一来源的本轮新增；三项互斥。
  assert.equal(stat.snapshot.sources.Y.newPages ?? 0, 0, 'Y 侧无本轮新增页（md5_equal 页已归为已重复）');
  assert.equal(stat.snapshot.sources.Y.dupPages, 0, '同页不被 Y 与 P 双记已重复');
  assert.equal(stat.snapshot.sources.P.newPages, 4, 'P 五页中 p2 已重复，余 4 页真实新增');
  assert.equal(stat.snapshot.sources.P.dupPages, 1, 'P 侧 p2 带 md5_equal 跨源归同证据＝已重复 1 张');
  // 跨源去重基底＝work.id：完整收录作品按去重后的作品身份计（同一 work 不双计）。
  assert.deepEqual(stat.snapshot.workCounts, { completeWorks: 1, partialWorks: 0 });
  assert.equal(stat.snapshot.newPages, 4, '页合计只数本轮真实新增页；已重复页 p2 不计入（Y 的 p2 与 P 的 p2 同页不双计）');
  assert.equal(stat.snapshot.totals.crossSourceWorkCount, 'deduped-by-work-id');
  assert.equal(stat.snapshot.unknown.length, 0, '全部可核实 → 无未知项');
});

test('435 批次三指标：①新收录图片页（页）②完整收录作品（个）③部分收录作品（个）按整批口径；不可信算出为 null 不代 0', (t) => {
  const c = setup(t);
  const round = c.rounds.ensureStartupRound();
  const pid = c.admission.admitSourceRecord(pRecord(800, ['a', 'b', 'c']), { now: clock() });
  recordAndRelease(c, round, { source: 'P', workId: pid.workId, sourcePid: '800' });
  const y = c.admission.admitSourceRecord(
    { source: 'Y', sourcePid: '801', contentKey: 'ck-801', resolution: '800x600', originUrl: 'https://yande.re/post/show/801' },
    { now: clock() },
  );
  recordAndRelease(c, round, { source: 'Y', workId: y.workId, sourcePid: '801' });
  assert.equal(c.rounds.closeIfIdle(round.id), true);
  const batch = c.counters.batchMetrics(c.repository.getRound(round.id).batch_id);
  // 统计对象＝当前整个真实批次（多画师/多轮次可信抓取收录）；下载成功数不参与（域内无下载事实）。
  assert.deepEqual(batch.kpis, { newPages: 4, completeWorks: 2, partialWorks: 0 });
  assert.equal(batch.batchId, c.repository.getRound(round.id).batch_id);
});

test('435（E6）反例：批次含页全集不可核实的 PID 时三指标一并保持未知（null），不拿已核实子集整数冒充整批总量', (t) => {
  const c = setup(t);
  const round = c.rounds.ensureStartupRound();
  const y = c.admission.admitSourceRecord(
    { source: 'Y', sourcePid: '901', contentKey: 'ck-901', resolution: '800x600', originUrl: 'https://yande.re/post/show/901' },
    { now: clock() },
  );
  recordAndRelease(c, round, { source: 'Y', workId: y.workId, sourcePid: '901' });
  const pendingPid = c.admission.admitSourceRecord(
    { source: 'P', sourcePid: '902', originUrl: 'https://www.pixiv.net/artworks/902', pagesPending: true },
    { now: clock() },
  );
  recordAndRelease(c, round, { source: 'P', workId: pendingPid.workId, sourcePid: '902' });
  assert.equal(c.rounds.closeIfIdle(round.id), true);
  const batch = c.counters.batchMetrics(c.repository.getRound(round.id).batch_id);
  assert.equal(batch.kpis.newPages, null, '页全集含未知项 → 未知/待核实，不能代以 0');
  assert.equal(batch.kpis.completeWorks, null, '存在不可核实作品 → 完整作品数一并未知（E6：不拿子集整数）');
  assert.equal(batch.kpis.partialWorks, null, '部分作品数一并未知（E6：确证为零才给 0）');
  assert.deepEqual(
    batch.workCounts,
    { completeWorks: null, partialWorks: null },
    'E6·r3 单一表示：batchMetrics.workCounts 与 roundSnapshot.workCounts 同源同值（同一事实不两套取值）',
  );
  assert.equal(batch.unknown.length, 1);
});
