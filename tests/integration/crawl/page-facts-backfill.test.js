// B04 · M3+M4 整改 r11：M3M4-FR9-E01/E02 类级修法回归（真 :memory: 库 + 真实
// engine→admission + backfill→组合根回调→repository.recordPageFact 链，不短路、不伪造持久事实）。
// E01：结算只读单一事实流（事件 id），不读版本行 created_at、不猜「之后是否成功」；
// E02：补捞成功取得 P 页全集经回调登记 page_facts_known，revisited 不再被压成永久未知。
// 与 page-facts-recovery.test.js／page-facts-pending.test.js 按功能边界分开（单文件 ≤20 KB），
// 共用 _crawl-fixture.js 夹具。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createSettlement, classifyPidPages } from '../../../src/server/crawl/settlement.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';

const NOW = 1700000000000;
const OLD = NOW - 5000;
const ORIGIN = 'https://www.pixiv.net/artworks/';
const p = (keys, pid = '42') => ({
  source: 'P', sourcePid: pid, originUrl: ORIGIN + pid,
  pages: keys.map((contentKey) => ({ contentKey, resolution: '800x600' })),
});
// 取页失败待定（backfill.js !r.ok → pagesPending），不是「取到 0 页」。
const pend = (pid = '42') => ({ source: 'P', sourcePid: pid, originUrl: ORIGIN + pid, pagesPending: true });

// 组合根同型接线（main.js:recordPageFacts）：回调只收 { workId, source }，
// 实现＝crawl 仓库 recordPageFact 唯一写函数；ts 取自同一 clock 源。
function wireFacts(c) {
  return ({ workId, source }) =>
    c.repository.recordPageFactForWork({ workId, source, kind: 'page_facts_known', ts: c.clock() });
}

function wire(c) {
  const settlement = createSettlement({ repository: c.repository, listVersions: createVersions(c.db).listByWork });
  return { settlement, counters: createCounters({ repository: c.repository, settlement }) };
}

// 本轮该 work 的页事实事件（列表按事件 id 升序，与 latestPageFactEvent 同口径）。
function factEvents(c, task) {
  return c.repository.listTaskEvents(task.id)
    .filter((e) => e.kind === 'page_facts_pending' || e.kind === 'page_facts_known')
    .map((e) => ({ kind: e.kind, ts: e.ts }));
}

// ① 同毫秒：pending.ts == 成功版本行 created_at（NOW）。r10 用严格 > 把同刻度真实成功
// 压成未知；修法后成功由 page_facts_known 事实（事件 id）定序，与时间戳无关。
test('M3M4-FR9-E01 ① 同毫秒 pending→成功：回调写 known，totalKnown=true（不再按 created_at>pending.ts 猜测）', async (t) => {
  const c = setupCrawl(t, { clock: () => NOW });
  // 历史 P 行（OLD）先于开轮登记。
  assert.equal(c.admission.admitSourceRecord(p(['h0']), { now: OLD }).result, 'independent');
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  await createTestEngine(c, {
    fetchRecords: async () => [pend()],
    accountsOf: () => [{ platform: 'P', accountUid: 'p' }],
  }).executeTask(task);
  // 同刻度补捞成功补页（versioned，created_at==NOW==pending.ts）→ 回调落 page_facts_known。
  const bf = createBackfill(c.db, { now: () => NOW, recordPageFacts: wireFacts(c) });
  const r = await bf.runBackfill('P', async () => [p(['h0', 'h1'])]);
  assert.equal(r.versioned, 1, '成功补页＝versioned');

  const evts = factEvents(c, task);
  assert.deepEqual(evts.map((e) => e.kind), ['page_facts_pending', 'page_facts_known'],
    '同一事实流按事件 id 定序：pending → known');
  assert.equal(evts[0].ts, evts[1].ts, '同毫秒：两条事实 ts 相同，事件 id 仍严格单调');

  const { settlement, counters } = wire(c);
  const works = c.repository.listWorksByRound(round.id);
  const wf = settlement.workFacts(works, round);
  assert.equal(wf.totalKnown, true, '成功事实为准，同毫秒不再被压成未知');
  assert.equal(counters.roundSnapshot(round.id, { now: NOW }).newPages, 1, '只数真实新增 p1');
});

// ② 关键负向断言（r11 验证 §1 要求）：pending 后存在 created_at 更晚的 P 版本行，
// 但没有任何 page_facts_known 成功事实 → 结算绝不判已知。旧 successAfterPending 恰在此臆断。
test('M3M4-FR9-E01 ② 更晚 P 版本行但无成功事实 → totalKnown=false、newPages=null（无成功事实绝不判已知）', async (t) => {
  const c = setupCrawl(t, { clock: () => NOW });
  // 历史 P 行 created_at 落在 pending.ts(NOW) 之后（跨来源时钟差）。
  const hist = c.admission.admitSourceRecord(p(['h0']), { now: NOW + 5000 });
  assert.equal(hist.result, 'independent');
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  await createTestEngine(c, {
    fetchRecords: async () => [pend()],
    accountsOf: () => [{ platform: 'P', accountUid: 'p' }],
  }).executeTask(task);
  // 本轮不登记任何成功事实（补捞刻意不注入回调，只有更晚版本行）。
  assert.deepEqual(factEvents(c, task).map((e) => e.kind), ['page_facts_pending'],
    '无任何 page_facts_known 成功事实');
  const rows = c.repository.listWorksByRound(round.id);
  const vRows = createVersions(c.db).listByWork(rows[0].work_id).filter((v) => v.source === 'P');
  assert.ok(vRows.some((v) => v.created_at > NOW), '确有 created_at 更晚的 P 版本行在册');

  const { settlement, counters } = wire(c);
  const wf = settlement.workFacts(rows, round);
  assert.equal(wf.totalKnown, false, '仅时间戳更晚、无成功事实 → 绝不判已知（G-CAND-329）');
  assert.equal(counters.roundSnapshot(round.id, { now: NOW }).newPages, null, '整轮 KPI 如实未知');
});

// ③ E02 类级修法：revisited（页全集已成功取得且与历史一致、零新增）经补捞回调写
// page_facts_known，settlement 不再永久 totalKnown=false。
test('M3M4-FR9-E02 ③ revisited 成功（补捞回调）→ totalKnown=true、newPages=0、completeness=complete', async (t) => {
  const c = setupCrawl(t, { clock: () => NOW });
  assert.equal(c.admission.admitSourceRecord(p(['h0', 'h1']), { now: OLD }).result, 'independent');
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  await createTestEngine(c, {
    fetchRecords: async () => [pend()],
    accountsOf: () => [{ platform: 'P', accountUid: 'p' }],
  }).executeTask(task);

  const bf = createBackfill(c.db, { now: () => NOW + 100, recordPageFacts: wireFacts(c) });
  const r = await bf.runBackfill('P', async () => [p(['h0', 'h1'])]);
  assert.equal(r.revisited, 1, '页集合与历史一致＝revisited（已核实零新增）');

  assert.deepEqual(factEvents(c, task).map((e) => e.kind), ['page_facts_pending', 'page_facts_known'],
    'revisited 成功经回调落 page_facts_known');
  const { settlement, counters } = wire(c);
  const wf = settlement.workFacts(c.repository.listWorksByRound(round.id), round);
  assert.equal(wf.totalKnown, true, '成功事实已可核实');
  const cls = classifyPidPages({ pages: wf.pages, totalKnown: wf.totalKnown });
  assert.equal(cls.newPages, 0, '与历史一致＝确定数 0');
  assert.equal(cls.completeness, 'complete', '应收录页全集齐全');
  const snap = counters.roundSnapshot(round.id, { now: NOW });
  assert.equal(snap.newPages, 0);
  assert.deepEqual(snap.unknown, [], '单 work 缺口不再把整轮 KPI 压成 null');
});

// ④ 回调按 crawl_work 真实行解析任务：work 从未登记入轮（无 crawl_work 行）→ 不写事件，
// 不建任务、不预填、不造行；轮内只有 pending 的 work 仍 totalKnown=false。
test('M3M4-FR9-E02 ④ 补捞成功但无对应 crawl_work 行 → 不写事件、轮仍 unknown（不造行）', async (t) => {
  const c = setupCrawl(t, { clock: () => NOW });
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  // 轮内 work A 只有 pending 事实（有 crawl_work 行）。
  await createTestEngine(c, {
    fetchRecords: async () => [pend('7')],
    accountsOf: () => [{ platform: 'P', accountUid: 'p' }],
  }).executeTask(task);
  // work B（pid 99）从未登记入轮：补捞成功 independent → 回调解析无 crawl_work 行 → 不写。
  const bf = createBackfill(c.db, { now: () => NOW, recordPageFacts: wireFacts(c) });
  const r = await bf.runBackfill('P', async () => [p(['b0'], '99')]);
  assert.equal(r.independent, 1);
  const known = c.db.prepare("SELECT * FROM crawl_task_event WHERE kind = 'page_facts_known'").all();
  assert.equal(known.length, 0, '无 crawl_work 行 → 不写 page_facts_known');
  const works = c.repository.listWorksByRound(round.id);
  assert.equal(works.length, 1, '不预填：未凭回调新建 crawl_work 行');

  const { settlement } = wire(c);
  const wf = settlement.workFacts(works, round);
  assert.equal(wf.totalKnown, false, '轮内 work A 只有 pending → 仍未知');
});

// ⑤ 跨轮：R1 收口（settled）后仅 pending；更晚轮补页（created_at 更晚）不再被结算层
// 当作本轮成功事实。旧 successAfterPending 全表读 P 行、无 round 过滤 → 他轮行冒充本轮。
test('M3M4-FR9-E01 ⑤ 跨轮：R1 收口后更晚轮补页不冒充本轮可核实（结算只读事实流）', async (t) => {
  const T0 = 1700000000000;
  const c = setupCrawl(t, { clock: () => T0 });
  const r1 = c.rounds.ensureStartupRound();
  const { task: t1 } = c.scheduler.ensureTask({ roundId: r1.id, artistId: 7, scope: 'incremental' });
  await createTestEngine(c, {
    fetchRecords: async () => [pend()],
    accountsOf: () => [{ platform: 'P', accountUid: 'p' }],
  }).executeTask(t1);
  // R1 收口（唯一结算翻转位）：其 crawl_work 行置 settled，回调不再向其登记事实。
  c.repository.settleRoundWorks(r1.id);
  // R2（真正更晚的新轮）：补捞给同一 work 成功补页（insert created_at 更晚的 P 行）。
  const r2 = c.rounds.openRescanRound();
  const bf = createBackfill(c.db, { now: () => T0 + 10000, recordPageFacts: wireFacts(c) });
  const r = await bf.runBackfill('P', async () => [p(['h0', 'h1'])]);
  assert.equal(r.versioned, 1);

  const events = c.db.prepare("SELECT kind FROM crawl_task_event WHERE kind LIKE 'page_facts%' ORDER BY id").all();
  assert.deepEqual(events.map((e) => e.kind), ['page_facts_pending'],
    'R1 只 pending；R2 无未结算 crawl_work 行 → 回调不写成功事实');
  const vRows = c.db.prepare("SELECT created_at FROM work_version WHERE source = 'P'").all();
  assert.ok(vRows.some((v) => v.created_at > T0), '确有更晚轮的 P 版本行在册');
  const { settlement } = wire(c);
  const wf = settlement.workFacts(c.repository.listWorksByRound(r1.id), r1);
  assert.equal(wf.totalKnown, false, 'R2 更晚 P 行不冒充 R1 可核实');
  assert.ok(r2.id > r1.id, 'R2 是独立于 R1 的更晚轮');
});

// ⑥ FR10-E01 类级修法：同 work 在两未结算轮并存——补捞 recordPageFactForWork 对两轮各写
// 一条 known，各归己轮任务、互不串轮（不猜 w.id）；engine 侧 recordPageFact({taskId}) 只写本轮、
// 不外溢他轮；两轮都按自己的事实流结算成 totalKnown=true。
test('M3M4-FR10-E01 ⑥ 双轮并存各写一条且互不污染（两轮 totalKnown=true，本轮新页数不外溢）', async (t) => {
  const c = setupCrawl(t, { clock: () => NOW });
  const seed = c.admission.admitSourceRecord(p(['h0']), { now: OLD });
  assert.equal(seed.result, 'independent');
  const W = seed.workId;
  // R1（增量）／R2（重扫）：两轮各有独立 task、该 work 的未结算 crawl_work 行、各一条 pending。
  const r1 = c.rounds.ensureStartupRound();
  const t1 = c.repository.createTask({ roundId: r1.id, artistId: 7, tier: 1, scope: 'incremental', now: NOW });
  c.repository.recordWork({ roundId: r1.id, source: 'P', workId: W, artistId: 7, releaseState: 'candidate', now: NOW });
  c.repository.appendTaskEvent({ taskId: t1.id, ts: NOW, kind: 'page_facts_pending', detail: { workId: W } });
  const r2 = c.rounds.openRescanRound();
  const t2 = c.repository.createTask({ roundId: r2.id, artistId: 8, tier: 1, scope: 'full_history', now: NOW });
  c.repository.recordWork({ roundId: r2.id, source: 'P', workId: W, artistId: 8, releaseState: 'candidate', now: NOW });
  c.repository.appendTaskEvent({ taskId: t2.id, ts: NOW, kind: 'page_facts_pending', detail: { workId: W } });
  const rows = c.db.prepare('SELECT round_id,work_id,settlement FROM crawl_work WHERE work_id = ? ORDER BY id').all(W);
  assert.equal(rows.length, 2, '同 work 两个未结算轮各一行');
  assert.ok(rows.every((r) => r.settlement === 'pending_settle'));

  // 补捞成功（组合根同型接线）→ recordPageFactForWork：≥2 轮全写，返回 2 个事件 id。
  const bf = createBackfill(c.db, { now: () => NOW + 100, recordPageFacts: wireFacts(c) });
  const rr = await bf.runBackfill('P', async () => [p(['h0', 'h1'])]);
  assert.equal(rr.versioned, 1, '成功补页＝versioned');
  const known = c.db.prepare("SELECT task_id FROM crawl_task_event WHERE kind = 'page_facts_known' ORDER BY id").all();
  assert.equal(known.length, 2, '两轮各写一条，不得只挑一轮');
  assert.deepEqual(known.map((e) => e.task_id).sort((a, b) => a - b), [t1.id, t2.id].sort((a, b) => a - b),
    '各归己轮任务，互不串轮（无 w.id DESC 猜轮）');

  // engine 本轮显式 taskId：known 只写本轮任务，不外溢到他轮任务。
  const t2Before = c.db.prepare("SELECT COUNT(*) AS n FROM crawl_task_event WHERE task_id = ? AND kind = 'page_facts_known'").get(t2.id).n;
  c.repository.recordPageFact({ taskId: t1.id, workId: W, ts: NOW + 2, kind: 'page_facts_known' });
  const t2After = c.db.prepare("SELECT COUNT(*) AS n FROM crawl_task_event WHERE task_id = ? AND kind = 'page_facts_known'").get(t2.id).n;
  assert.equal(t2After, t2Before, '本轮 recordPageFact 不向他轮任务写事实（本轮新页数不外溢）');

  // 两轮各自按自己的事实流结算：都 totalKnown=true，不再「本轮 false + 他轮 newPages=1」。
  const { settlement, counters } = wire(c);
  const f1 = settlement.workFacts(c.repository.listWorksByRound(r1.id), r1);
  const f2 = settlement.workFacts(c.repository.listWorksByRound(r2.id), r2);
  assert.equal(f1.totalKnown, true, 'R1 本轮可核实');
  assert.equal(f2.totalKnown, true, 'R2 同事实对每轮都为真，各自可核实');
  const s1 = counters.roundSnapshot(r1.id, { now: NOW });
  const s2 = counters.roundSnapshot(r2.id, { now: NOW });
  assert.notEqual(s1.newPages, null, 'R1 新页数为确定数，不再因事实外溢压成 null');
  assert.notEqual(s2.newPages, null, 'R2 新页数不再凭他轮事实失真');
  assert.deepEqual(s1.unknown, []);
  assert.deepEqual(s2.unknown, []);
});

// ⑦ 0 条未结算轮 → 不写：不建任务、不预填、不造行（第 4 项）。
test('M3M4-FR10-E01 ⑦ 0 条未结算轮：recordPageFactForWork 返回 []、事件数 0', async (t) => {
  const c = setupCrawl(t, { clock: () => NOW });
  const seed = c.admission.admitSourceRecord(p(['h0']), { now: OLD });
  const W = seed.workId;
  const round = c.rounds.ensureStartupRound();
  const task = c.repository.createTask({ roundId: round.id, artistId: 7, tier: 1, scope: 'incremental', now: NOW });
  c.repository.recordWork({ roundId: round.id, source: 'P', workId: W, artistId: 7, releaseState: 'candidate', now: NOW });
  c.repository.appendTaskEvent({ taskId: task.id, ts: NOW, kind: 'page_facts_pending', detail: { workId: W } });
  // 该 work 全部 crawl_work 行结算 → 0 条未结算轮。
  c.repository.settleRoundWorks(round.id);
  const workRows = c.db.prepare('SELECT settlement FROM crawl_work WHERE work_id = ?').all(W);
  assert.ok(workRows.length > 0 && workRows.every((r) => r.settlement === 'settled'), '该 work 已无未结算轮');
  const evBefore = c.db.prepare('SELECT COUNT(*) AS n FROM crawl_task_event').get().n;
  const taskBefore = c.db.prepare('SELECT COUNT(*) AS n FROM crawl_task').get().n;
  const workBefore = c.db.prepare('SELECT COUNT(*) AS n FROM crawl_work').get().n;
  const ids = c.repository.recordPageFactForWork({ workId: W, source: 'P', kind: 'page_facts_known', ts: NOW + 1 });
  assert.deepEqual(ids, [], '0 条未结算轮 → 返回 []');
  assert.equal(c.db.prepare("SELECT COUNT(*) AS n FROM crawl_task_event WHERE kind = 'page_facts_known'").get().n, 0,
    'page_facts_known 事件数 0');
  assert.equal(c.db.prepare('SELECT COUNT(*) AS n FROM crawl_task_event').get().n, evBefore, '事件总数不变');
  assert.equal(c.db.prepare('SELECT COUNT(*) AS n FROM crawl_task').get().n, taskBefore, '不建任务');
  assert.equal(c.db.prepare('SELECT COUNT(*) AS n FROM crawl_work').get().n, workBefore, '不预填行');
});
