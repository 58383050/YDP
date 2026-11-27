// B04 · M3+M4 整改 r10：E02 时序口径的「缺口与归属」诊断（需求 4）。
// 场景：本轮先 pending（engine 落 page_facts_pending 事件），随后「成功」经
// backfill.runBackfill 直调 admission 且页集合与历史一致（revisited：不插版本行、
// 不写任务事件）。目的：如实展示既有持久事实里「成功」无法在 pending 之后定序，
// 结算不臆断成功（totalKnown=false），缺口登记归属，不伪造 known。
// 只读真 :memory: 库，不改产品代码、不改证据脚本以外的任何文件。
import { setupCrawl, createTestEngine } from '../../../tests/unit/crawl/_crawl-fixture.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';

const NOW = 1700000000000;
const OLD = NOW - 5000;
const PID = '42';
const ORIGIN = 'https://www.pixiv.net/artworks/42';
const p = (keys) => ({
  source: 'P', sourcePid: PID, originUrl: ORIGIN,
  pages: keys.map((contentKey) => ({ contentKey, resolution: '800x600' })),
});
const pending = () => ({ source: 'P', sourcePid: PID, originUrl: ORIGIN, pagesPending: true });

// 夹具需 node:test 的 t.after 关库，这里用 node:test 的一个 test 承载，
// 把「既有持久事实」与结算结论如实打印，断言只钉住「不臆断成功」。
import test from 'node:test';
import assert from 'node:assert/strict';

test('E02-GAP backfill revisited 成功不落新持久事实 → 无法定序 → totalKnown=false（缺口如实登记）', async (t) => {
  const c = setupCrawl(t, { clock: () => NOW });
  // 历史 P 页全集（更早轮）。
  await createBackfill(c.db, { now: () => OLD }).runBackfill('P', async () => [p(['h0'])]);
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });

  // 本轮 pending：engine 落 page_facts_pending 事件。
  await createTestEngine(c, {
    accountsOf: () => [{ platform: 'P', accountUid: 'p' }],
    fetchRecords: async () => [pending()],
  }).executeTask(task);

  // 之后「成功」经 backfill，页集合与历史一致 → revisited：不插版本行、不写任务事件。
  const r = await createBackfill(c.db, { now: () => NOW + 100 })
    .runBackfill('P', async () => [p(['h0'])]);
  assert.equal(r.revisited, 1);
  assert.equal(r.versioned, 0);

  const events = c.db.prepare('SELECT id, ts, kind, detail_json FROM crawl_task_event ORDER BY id').all();
  const versions = c.db.prepare('SELECT id, work_id, source, page_key, created_at FROM work_version ORDER BY id').all();
  const roundRow = c.db.prepare('SELECT id, status, started_at, ended_at FROM crawl_round WHERE id = ?').get(round.id);
  console.log('EVENTS=' + JSON.stringify(events));
  console.log('WORK_VERSION=' + JSON.stringify(versions));
  console.log('ROUND=' + JSON.stringify(roundRow));
  console.log('BACKFILL_RESULT=' + JSON.stringify({ revisited: r.revisited, versioned: r.versioned }));

  const settlement = createSettlement({ repository: c.repository, listVersions: createVersions(c.db).listByWork });
  const counters = createCounters({ repository: c.repository, settlement });
  const works = c.repository.listWorksByRound(round.id);
  const wf = settlement.workFacts(works, round);
  const newPages = counters.roundSnapshot(round.id, { now: NOW + 100 }).newPages;
  console.log('WORKFACTS=' + JSON.stringify({ totalKnown: wf.totalKnown, newPages }));
  // 既有持久事实里最新页事实仍是 pending；成功未留下任何更晚的可观测事实 → 不臆断成功。
  assert.equal(wf.totalKnown, false, '无更晚成功事实 → 不臆断已核实（缺口如实呈现）');
  assert.equal(newPages, null, '不以 0 冒充未知（G-CAND-329）');
  console.log('GAP_CONCLUSION=un-orderable-from-existing-facts; attribution=work-scoped page-fact fact on admission/backfill path (see r10 report §E02 时序口径/归属)');
});
