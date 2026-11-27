// r9 一审独立探针：successAfterPending = pVersionRows.some(created_at > pending.ts)
// 无 round 过滤 → 他轮（更晚轮）P 版本行冒充本轮成功（不依赖人为时钟差，全部用真实 Date.now 序的单增注入）。
import { pathToFileURL } from 'node:url';
import test from 'node:test';
const base = pathToFileURL(process.cwd() + '/').href;
const { setupCrawl, createTestEngine } = await import(base + 'tests/unit/crawl/_crawl-fixture.js');
const { createSettlement } = await import(base + 'src/server/crawl/settlement.js');
const { createVersions } = await import(base + 'src/server/platform/works/versions.js');
const { createBackfill } = await import(base + 'src/server/platform/works/backfill.js');

const ORIGIN = 'https://www.pixiv.net/artworks/';
const p = (keys, pid = '42') => ({ source: 'P', sourcePid: pid, originUrl: ORIGIN + pid, pages: keys.map((contentKey) => ({ contentKey, resolution: '800x600' })) });
const pend = (pid = '42') => ({ source: 'P', sourcePid: pid, originUrl: ORIGIN + pid, pagesPending: true });

test('CROSS-ROUND：R1 只 pending；R2（更晚轮）给同一 work 补页 → R1 被他轮行判成 totalKnown=true', async (t) => {
  const T0 = 1700000000000;
  const c = setupCrawl(t, { clock: () => T0 });
  // R1
  const r1 = c.rounds.ensureStartupRound();
  const { task: t1 } = c.scheduler.ensureTask({ roundId: r1.id, artistId: 7, scope: 'incremental' });
  await createTestEngine(c, { fetchRecords: async () => [pend()], accountsOf: () => [{ platform: 'P', accountUid: 'p' }] }).executeTask(t1);

  // R2（更晚开始时间），backfill 给同一 work 成功补页（插 created_at 更晚的 P 行），R1 无成功事件
  const r2 = c.rounds.ensureStartupRound();
  const bf = await createBackfill(c.db, { now: () => T0 + 10000 }).runBackfill('P', async () => [p(['h0', 'h1'])]);

  const settlement = createSettlement({ repository: c.repository, listVersions: createVersions(c.db).listByWork });
  const r1Works = c.repository.listWorksByRound(r1.id);
  const wf = settlement.workFacts(r1Works, r1);
  const versions = c.db.prepare("SELECT created_at FROM work_version WHERE source='P' ORDER BY created_at").all();
  const events = c.db.prepare("SELECT ts, kind FROM crawl_task_event WHERE kind LIKE 'page_facts%' ORDER BY id").all();
  console.log('CROSS_ROUND r1.started_at=' + r1.started_at + ' r2.started_at=' + r2.started_at);
  console.log('CROSS_ROUND versions=' + JSON.stringify(versions) + ' bf=' + JSON.stringify({ versioned: bf.versioned }));
  console.log('CROSS_ROUND events=' + JSON.stringify(events));
  console.log('CROSS_ROUND R1 totalKnown=' + wf.totalKnown + '（R1 只有 pending，却因 R2 的更晚 P 行被臆断成功 → ' + (wf.totalKnown === true ? '他轮行冒充本轮可核实(判错/违反 settlement.js:105 注释)' : 'unknown') + '）');
});
