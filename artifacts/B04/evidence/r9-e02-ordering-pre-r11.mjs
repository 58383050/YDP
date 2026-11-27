// r9 一审独立探针：latestPageFactEvent(id 定序) + pVersionRows.some(created_at > pending.ts) 两把序
// 在「同毫秒」「跨来源时钟差」下是否判错。真 :memory: 库 + 真实 engine/backfill 链。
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

async function run(t, { clockNow, historyNow, backfillNow, backfillKeys }) {
  const c = setupCrawl(t, { clock: () => clockNow });
  await createBackfill(c.db, { now: () => historyNow }).runBackfill('P', async () => [p(['h0'])]);
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  await createTestEngine(c, { fetchRecords: async () => [pend()], accountsOf: () => [{ platform: 'P', accountUid: 'p' }] }).executeTask(task);
  let bf = null;
  if (backfillKeys) bf = await createBackfill(c.db, { now: () => backfillNow }).runBackfill('P', async () => [p(backfillKeys)]);
  const settlement = createSettlement({ repository: c.repository, listVersions: createVersions(c.db).listByWork });
  const works = c.repository.listWorksByRound(round.id);
  const wf = settlement.workFacts(works, round);
  const versions = c.db.prepare('SELECT created_at FROM work_version WHERE source = ? ORDER BY id').all('P');
  const pendEvt = c.db.prepare("SELECT ts FROM crawl_task_event WHERE kind = 'page_facts_pending' ORDER BY id DESC LIMIT 1").get();
  return { wf, versions: versions.map((v) => v.created_at), pendingTs: pendEvt?.ts, bf };
}

// 同毫秒：pending.ts == 成功版本行 created_at（NOW）。r10 用严格 > → 不认成功。
test('SAME-MS：pending@NOW 后 versioned 成功补页 created_at==NOW（同刻度）', async (t) => {
  const NOW = 1700000000000;
  const r = await run(t, { clockNow: NOW, historyNow: NOW - 5000, backfillNow: NOW, backfillKeys: ['h0', 'h1'] });
  console.log('SAME_MS pendingTs=' + r.pendingTs + ' versionCreatedAt=' + JSON.stringify(r.versions) + ' bf=' + JSON.stringify({ versioned: r.bf?.versioned }));
  console.log('SAME_MS_RESULT totalKnown=' + r.wf.totalKnown + '（真实成功已发生却因 created_at==pending.ts 被严格>排除 → ' + (r.wf.totalKnown === false ? '已核实被压成未知(判错)' : 'known') + '）');
});

// 跨来源时钟差：历史行 created_at 落在 pending.ts 之后（不同时钟域），some(created_at>ts) 误判为「pending 后成功」。
test('CLOCK-SKEW：历史 P 行 created_at(NOW+5000) > pending.ts(NOW)，但本轮无任何成功', async (t) => {
  const NOW = 1700000000000;
  const r = await run(t, { clockNow: NOW, historyNow: NOW + 5000, backfillNow: NOW, backfillKeys: null });
  console.log('SKEW pendingTs=' + r.pendingTs + ' versionCreatedAt=' + JSON.stringify(r.versions) + ' bf=' + r.bf);
  console.log('SKEW_RESULT totalKnown=' + r.wf.totalKnown + '（仅历史行时间戳更晚即臆断成功 → ' + (r.wf.totalKnown === true ? '违反 G-CAND-329 不可确认不得伪造已完成' : 'unknown') + '）');
});
