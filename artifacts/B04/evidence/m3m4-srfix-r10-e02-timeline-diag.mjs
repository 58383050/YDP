// B04 · M3+M4 整改 r10：E02 时序事实诊断（只读，不改产品代码）。
// 目的：列出「只 pending(D)」/「pending 后 versioned 成功」/「pending 后 revisited 成功(U)」
// 三种情形下 crawl_task_event / crawl_work / work_version 的真实持久事实，
// 据以判定「成功」与「pending」能否从既有事实定序，以及定序轴是什么。
import { setupCrawl, createTestEngine } from '../../../tests/unit/crawl/_crawl-fixture.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';

const NOW = 1700000000000;
const OLD = NOW - 5000;
const p = (keys) => ({
  source: 'P', sourcePid: '42', originUrl: 'https://www.pixiv.net/artworks/42',
  pages: keys.map((contentKey) => ({ contentKey, resolution: '800x600' })),
});
const pendingRec = { source: 'P', sourcePid: '42', originUrl: 'https://www.pixiv.net/artworks/42', pagesPending: true };

function dump(label, db, roundId) {
  const events = db.prepare('SELECT id, task_id, ts, kind, detail_json FROM crawl_task_event ORDER BY id').all();
  const works = db.prepare('SELECT id, round_id, source, work_id, settlement FROM crawl_work ORDER BY id').all();
  const versions = db.prepare('SELECT id, work_id, source, page_key, page_basis, content_key, created_at FROM work_version ORDER BY id').all();
  console.log(`\n===== ${label} =====`);
  console.log('EVENTS=' + JSON.stringify(events));
  console.log('CRAWL_WORK=' + JSON.stringify(works));
  console.log('WORK_VERSION=' + JSON.stringify(versions));
  const round = db.prepare('SELECT id, status, started_at, ended_at FROM crawl_round WHERE id=?').get(roundId);
  console.log('ROUND=' + JSON.stringify(round));
}

async function scenario(secondStep) {
  const db = setupCrawl({ after() {} }, { clock: () => NOW }).db;
  // 注意：setupCrawl 会 t.after(close)，这里用独立装配避免关闭；直接复用其 repository 等。
  return db;
}

// 直接用 setupCrawl 的装配，但保留 db 引用
async function run() {
  const c = setupCrawl({ after() {} }, { clock: () => NOW });
  const { db, repository, rounds, scheduler } = c;
  await createBackfill(db, { now: () => OLD }).runBackfill('P', async () => [p(['h0'])]);
  const round = rounds.ensureStartupRound();
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  const engine = createTestEngine(c, {
    fetchRecords: async () => [pendingRec],
    accountsOf: () => [{ platform: 'P', accountUid: 'p' }],
  });
  await engine.executeTask(task);
  dump('① 只 pending（D：有历史 P 行 + 本轮取页失败）', db, round.id);
  return { c, round, task, db };
}

// 独立跑三个场景（各自新库）
for (const [name, second] of [
  ['① 只 pending (D)', null],
  ['② pending + versioned 成功补页', () => [p(['h0', 'h1'])]],
  ['③ pending + revisited 成功（页集合与历史一致）', () => [p(['h0'])]],
]) {
  const c = setupCrawl({ after() {} }, { clock: () => NOW });
  const { db, repository, rounds, scheduler } = c;
  await createBackfill(db, { now: () => OLD }).runBackfill('P', async () => [p(['h0'])]);
  const round = rounds.ensureStartupRound();
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  const engine = createTestEngine(c, {
    fetchRecords: async () => [pendingRec],
    accountsOf: () => [{ platform: 'P', accountUid: 'p' }],
  });
  await engine.executeTask(task);
  let r = null;
  if (second) {
    r = await createBackfill(db, { now: () => NOW + 100 }).runBackfill('P', async () => second());
  }
  dump(name + (r ? ` [backfill results: versioned=${r.versioned} revisited=${r.revisited} pagePending=${r.pagePending}]` : ''), db, round.id);
  db.close();
}
