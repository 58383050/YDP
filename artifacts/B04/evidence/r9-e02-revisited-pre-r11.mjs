// r9 一审独立探针（仓库外，只读）：§2.7 revisited 缺口 = 二审 r4 E02 的同语义变体。
// 对照三条「本轮成功取得页全集」生产路径，按 G-CAND-213/329 应有值打印实际值。
import { pathToFileURL } from 'node:url';
import test from 'node:test';
const base = pathToFileURL(process.cwd() + '/').href;
const { setupCrawl, createTestEngine } = await import(base + 'tests/unit/crawl/_crawl-fixture.js');
const { createSettlement } = await import(base + 'src/server/crawl/settlement.js');
const { createCounters } = await import(base + 'src/server/crawl/counters.js');
const { createVersions } = await import(base + 'src/server/platform/works/versions.js');
const { createBackfill } = await import(base + 'src/server/platform/works/backfill.js');

const NOW = 1700000000000;
const OLD = NOW - 5000;
const ORIGIN = 'https://www.pixiv.net/artworks/';
const p = (keys, pid = '42') => ({ source: 'P', sourcePid: pid, originUrl: ORIGIN + pid, pages: keys.map((contentKey) => ({ contentKey, resolution: '800x600' })) });
const pend = (pid = '42') => ({ source: 'P', sourcePid: pid, originUrl: ORIGIN + pid, pagesPending: true });

async function wire(t, { history, engineRecords, backfillAfter, extraNewWork }) {
  const c = setupCrawl(t, { clock: () => NOW });
  if (history) c.admission.admitSourceRecord(p(history), { now: OLD });
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  const recs = [...(engineRecords || [])];
  if (extraNewWork) recs.push(p(extraNewWork.keys, extraNewWork.pid));
  if (recs.length) {
    await createTestEngine(c, { fetchRecords: async () => recs, accountsOf: () => [{ platform: 'P', accountUid: 'p' }] }).executeTask(task);
  }
  let bf = null;
  if (backfillAfter) bf = await createBackfill(c.db, { now: () => NOW + 100 }).runBackfill('P', async () => backfillAfter);
  const settlement = createSettlement({ repository: c.repository, listVersions: createVersions(c.db).listByWork });
  const counters = createCounters({ repository: c.repository, settlement });
  const works = c.repository.listWorksByRound(round.id);
  const byWork = new Map();
  for (const w of works) { if (!byWork.has(w.work_id)) byWork.set(w.work_id, []); byWork.get(w.work_id).push(w); }
  const wfs = [...byWork.values()].map((rows) => settlement.workFacts(rows, round));
  const snap = counters.roundSnapshot(round.id, { now: NOW + 100 });
  const events = c.repository.listTaskEvents(task.id).filter((e) => /page_facts/.test(e.kind)).map((e) => e.kind);
  return { c, round, wfs, snap, events, bf, workCount: works.length };
}

test('A revisited 变体（r4 E02 同语义）：backfill 成功取得页全集且与历史一致', async (t) => {
  const r = await wire(t, { history: ['h0'], engineRecords: [pend()], backfillAfter: [p(['h0'])] });
  console.log('A_BF=' + JSON.stringify({ revisited: r.bf.revisited, versioned: r.bf.versioned }) + ' EVENTS=' + JSON.stringify(r.events));
  console.log('A_ACTUAL totalKnown=' + r.wfs[0].totalKnown + ' roundNewPages=' + JSON.stringify(r.snap.newPages) + ' workCounts=' + JSON.stringify(r.snap.workCounts) + ' unknown=' + r.snap.unknown.length);
  console.log('A_EXPECTED_BY_G213_329 totalKnown=true newPages=0（页全集已成功取得、与历史一致＝已核实零新增）');
  console.log('A_DEFECT=' + (r.wfs[0].totalKnown === false || r.snap.newPages !== 0));
});

test('B versioned 对照（r10 已修）：backfill 成功补页插更晚版本行', async (t) => {
  const r = await wire(t, { history: ['h0'], engineRecords: [pend()], backfillAfter: [p(['h0', 'h1'])] });
  console.log('B_BF=' + JSON.stringify({ revisited: r.bf.revisited, versioned: r.bf.versioned }));
  console.log('B_ACTUAL totalKnown=' + r.wfs[0].totalKnown + ' roundNewPages=' + JSON.stringify(r.snap.newPages));
});

test('C engine 同轮 U 型对照（r10 用例③）：engine 写 page_facts_known', async (t) => {
  const r = await wire(t, { history: ['h0'], engineRecords: [pend(), p(['h0'])] });
  console.log('C_EVENTS=' + JSON.stringify(r.events));
  console.log('C_ACTUAL totalKnown=' + r.wfs[0].totalKnown + ' roundNewPages=' + JSON.stringify(r.snap.newPages));
});

test('D 整轮 KPI 污染：1 个 revisited work + 1 个正常新增 work', async (t) => {
  const r = await wire(t, {
    history: ['h0'],
    engineRecords: [pend()],
    backfillAfter: [p(['h0'])],
    extraNewWork: { keys: ['z0'], pid: '99' },
  });
  console.log('D_WORKCOUNT=' + r.workCount + ' PER_WORK_TOTALKNOWN=' + JSON.stringify(r.wfs.map((w) => w.totalKnown)));
  console.log('D_ROUND newPages=' + JSON.stringify(r.snap.newPages) + ' workCounts=' + JSON.stringify(r.snap.workCounts) + ' unknown=' + r.snap.unknown.length);
  console.log('D_NOTE 其中 work99 本轮真实新增 1 页；若 roundNewPages=null 即「单 work 缺口拖垮整轮 KPI」');
});
