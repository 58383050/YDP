import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createPublishing } from '../../../src/server/crawl/publishing.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createNewSiteSimilarityGate } from '../../../src/server/similarity/new-site-gate.js';
import { normalizePair } from '../../../src/server/similarity/pairing.js';

function openMigratedMemoryDb(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);
  return db;
}

function seedArtistScale(db, {
  artistId = 1,
  existingCount = 240,
  newCount = 200,
  backgroundRows = 15000,
  missingNewIndices = [newCount - 1],
} = {}) {
  const now = 100000;
  db.exec('BEGIN');
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (?, '{}', 'confirmed')").run(artistId);
    db.prepare("INSERT INTO account (artist_id, platform, account_uid, status, first_full_done) VALUES (?, 'Y', 'y-old', 'active', 1)").run(artistId);
    db.prepare("INSERT INTO account (artist_id, platform, account_uid, status, first_full_done) VALUES (?, 'TWITTER', 'tw-new', 'active', 1)").run(artistId);

    const oldRoundId = Number(
      db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b-old', 'incremental', 'closed', ?)").run(now).lastInsertRowid,
    );
    const newRoundId = Number(
      db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b-new', 'incremental', 'settling', ?)").run(now).lastInsertRowid,
    );

    const insWork = db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)');
    const insVer = db.prepare(
      'INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    const insCrawl = db.prepare(
      'INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site, released_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    );
    const insPair = db.prepare(
      `INSERT INTO similarity_pair
         (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, reason, created_at)
       VALUES (?, NULL, ?, ?, ?, ?, 'no_match', 'completed', 'admission', NULL, ?)`,
    );

    const existingIds = [];
    let nextWorkId = 1000;
    for (let i = 0; i < existingCount; i += 1) {
      const wid = nextWorkId++;
      existingIds.push(wid);
      insWork.run(wid, now);
      insVer.run(wid, 'Y', String(wid), '1600x1200', `ck-${wid}`, null, now);
      insCrawl.run(oldRoundId, 'Y', wid, artistId, 'released', now, 0, now);
    }

    // Background crawl_work rows for other artists to reflect real table scan pressure
    if (backgroundRows > 0) {
      db.prepare("INSERT INTO artist (id, source_names, status) VALUES (9999, '{}', 'confirmed')").run();
      for (let i = 0; i < backgroundRows; i += 1) {
        const wid = 500000 + i;
        insCrawl.run(oldRoundId, 'Y', wid, 9999, 'released', now, 0, now);
      }
    }

    const newWorks = [];
    for (let i = 0; i < newCount; i += 1) {
      const wid = nextWorkId++;
      insWork.run(wid, now);
      insVer.run(wid, 'TWITTER', String(wid), '1600x1200', `ck-${wid}`, null, now);
      insCrawl.run(newRoundId, 'TWITTER', wid, artistId, 'gate_pending', now, 1, null);
      newWorks.push({ work_id: wid, source: 'TWITTER' });
    }

    const missingSet = new Set(missingNewIndices);
    for (let nIdx = 0; nIdx < newWorks.length; nIdx += 1) {
      const nw = newWorks[nIdx].work_id;
      for (let eIdx = 0; eIdx < existingIds.length; eIdx += 1) {
        if (missingSet.has(nIdx) && eIdx === existingIds.length - 1) continue;
        const n = normalizePair({ workId: nw, pageKey: null, peerWorkId: existingIds[eIdx], peerPageKey: null });
        insPair.run(artistId, n.leftPage.workId, n.leftPage.pageKey, n.rightPage.workId, n.rightPage.pageKey, now);
      }
    }

    db.exec('COMMIT');
    return { oldRoundId, newRoundId, existingIds, newWorks };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

test('perf/stall red-green: existingRows 走覆盖索引 + listIncompleteWorkIds 不阻塞事件循环', (t) => {
  const db = openMigratedMemoryDb(t);
  const { existingIds, newWorks } = seedArtistScale(db, {
    artistId: 1,
    existingCount: 240,
    newCount: 200,
    backgroundRows: 15000,
    missingNewIndices: [199],
  });

  // 1) existingRows 必须走 idx_crawl_work_existing_artist 覆盖索引，禁止 SCAN crawl_work / TEMP B-TREE
  const plan = db.prepare(
    `EXPLAIN QUERY PLAN
      SELECT DISTINCT work_id, source FROM crawl_work
       WHERE artist_id = ? AND initial_site = 0 AND release_state IN ('released', 'partial_released')`,
  ).all(1).map((r) => r.detail).join(' | ');
  assert.match(plan, /SEARCH crawl_work USING COVERING INDEX/i, `existingRows 应命中覆盖索引，实际计划: ${plan}`);
  assert.doesNotMatch(plan, /TEMP B-TREE/i, `existingRows 不得产生 TEMP B-TREE，实际计划: ${plan}`);

  const gate = createNewSiteSimilarityGate({ db });

  // 2) 未完成态 stopAtFirst=true（gates.applySimilarity 热路径）：连续 5 次应在极短时间内完成
  const t0 = performance.now();
  for (let i = 0; i < 5; i += 1) {
    const incomplete = gate.listIncompleteWorkIds({ artistId: 1, works: newWorks, stopAtFirst: true });
    assert.ok(incomplete.size >= 1);
  }
  const stopAtFirstMs = performance.now() - t0;

  // 3) 全量核验（gate-recovery 路径，1 项缺失）：必须准确找出缺失项且快速完成
  const t1 = performance.now();
  const fullMissing = gate.listIncompleteWorkIds({ artistId: 1, works: newWorks });
  const fullIncompleteMs = performance.now() - t1;
  assert.deepEqual([...fullMissing], [newWorks[199].work_id]);

  // 4) 补齐最后 1 条 pair 后全量核验（48,000 对全通过）：必须返回空集且快速完成
  const lastPair = normalizePair({
    workId: newWorks[199].work_id,
    pageKey: null,
    peerWorkId: existingIds[existingIds.length - 1],
    peerPageKey: null,
  });
  db.prepare(
    `INSERT INTO similarity_pair
       (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, reason, created_at)
     VALUES (1, NULL, ?, ?, ?, ?, 'no_match', 'completed', 'admission', NULL, 100001)`,
  ).run(lastPair.leftPage.workId, lastPair.leftPage.pageKey, lastPair.rightPage.workId, lastPair.rightPage.pageKey);

  const t2 = performance.now();
  const fullComplete = gate.listIncompleteWorkIds({ artistId: 1, works: newWorks });
  const fullCompleteMs = performance.now() - t2;
  assert.equal(fullComplete.size, 0);

  // 严格卡顿预算：原实现需 ~300-600ms+（含全表扫描 + 50k 字符串 Set + 嵌套 canonicalPairKey）
  assert.ok(stopAtFirstMs < 25, `stopAtFirst 5 次总耗时应 < 25ms，实测 ${stopAtFirstMs.toFixed(2)}ms`);
  assert.ok(fullIncompleteMs < 60, `全量核验(缺失1项)应 < 60ms，实测 ${fullIncompleteMs.toFixed(2)}ms`);
  assert.ok(fullCompleteMs < 60, `全量核验(48k全过)应 < 60ms，实测 ${fullCompleteMs.toFixed(2)}ms`);
});

test('perf/stall red-green: publishing.settle 多轮不重复扫描无关画师且低延迟', (t) => {
  const db = openMigratedMemoryDb(t);
  const now = 200000;
  const { newRoundId, newWorks } = seedArtistScale(db, {
    artistId: 1,
    existingCount: 200,
    newCount: 150,
    backgroundRows: 10000,
    missingNewIndices: [149],
  });

  // 为 artist 1 的 150 个新站作品落 pair=similarityOk 回执，使该组进入 verifyNewSiteWorks
  const task1 = Number(
    db.prepare("INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, 1, 1, 'incremental', 'done', ?, ?)")
      .run(newRoundId, now, now).lastInsertRowid,
  );
  const insEvt = db.prepare("INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, 'pair', ?)");
  db.exec('BEGIN');
  for (const w of newWorks) {
    insEvt.run(task1, now, JSON.stringify({ workId: w.work_id, source: 'TWITTER', sourcePid: String(w.work_id), coverOk: true, similarityOk: true, pendingWorks: [] }));
  }

  // 再制造 10 个其他画师的 settling 轮（均有 gate_pending 新站作品但各自无关）
  for (let a = 2; a <= 11; a += 1) {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (?, '{}', 'confirmed')").run(a);
    db.prepare("INSERT INTO account (artist_id, platform, account_uid, status, first_full_done) VALUES (?, 'Y', ?, 'active', 1)").run(a, `y-${a}`);
    db.prepare("INSERT INTO account (artist_id, platform, account_uid, status, first_full_done) VALUES (?, 'TWITTER', ?, 'active', 1)").run(a, `tw-${a}`);
    const rOld = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'incremental', 'closed', ?)").run(`b-old-${a}`, now).lastInsertRowid);
    const rNew = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'incremental', 'settling', ?)").run(`b-new-${a}`, now).lastInsertRowid);
    const eWid = 800000 + a * 10;
    const nWid = 800000 + a * 10 + 1;
    db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(eWid, now);
    db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(nWid, now);
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, 'Y', ?, '1000x1000', ?, NULL, ?)").run(eWid, String(eWid), `ck-${eWid}`, now);
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, 'TWITTER', ?, '1000x1000', ?, NULL, ?)").run(nWid, String(nWid), `ck-${nWid}`, now);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site, released_at) VALUES (?, 'Y', ?, ?, 'released', ?, 0, ?)").run(rOld, eWid, a, now, now);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site, released_at) VALUES (?, 'TWITTER', ?, ?, 'gate_pending', ?, 1, NULL)").run(rNew, nWid, a, now);
    const tId = Number(db.prepare("INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, ?, 1, 'incremental', 'done', ?, ?)").run(rNew, a, now, now).lastInsertRowid);
    insEvt.run(tId, now, JSON.stringify({ workId: nWid, source: 'TWITTER', sourcePid: String(nWid), coverOk: true, similarityOk: true, pendingWorks: [] }));
  }
  db.exec('COMMIT');

  const repository = createCrawlRepository(db);
  const rounds = createRounds({ repository, clock: () => now });
  const realGate = createNewSiteSimilarityGate({ db });
  const verifyCallsByArtist = new Map();
  const gates = createGates({
    repository,
    clock: () => now,
    verifyNewSiteWorks: (args) => {
      verifyCallsByArtist.set(args.artistId, (verifyCallsByArtist.get(args.artistId) ?? 0) + 1);
      return realGate.listIncompleteWorkIds(args);
    },
  });
  const publishing = createPublishing({
    repository,
    gates,
    rounds,
    isImportPending: () => false,
    accountsOf: () => [],
  });

  const t0 = performance.now();
  publishing.settle();
  const settleMs = performance.now() - t0;

  // 原实现会在 11 个轮次中对 artist 1 重复调用 11 次 verifyNewSiteWorks！
  assert.equal(verifyCallsByArtist.get(1), 1, `artist 1 仅在包含其待发布作品的轮次核验 1 次，实测 ${verifyCallsByArtist.get(1)} 次`);
  assert.ok(settleMs < 80, `11 轮 publishing.settle() 应 < 80ms，实测 ${settleMs.toFixed(2)}ms`);
});

test('#83/#84/#85 语义边界与负例: 多页P、cover_unavailable、无页作品、自配对与实时变更', (t) => {
  const db = openMigratedMemoryDb(t);
  const now = 50000;
  db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed')").run();
  const oldRound = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('o', 'incremental', 'closed', ?)").run(now).lastInsertRowid);
  const newRound = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('n', 'incremental', 'settling', ?)").run(now).lastInsertRowid);

  // 既有作品: E1 (Y 单页 null), E2 (P 两页 p0/p1 + 1条无 page_key 行应被忽略)
  for (const id of [10, 20, 30, 40, 50]) db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(id, now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (10, 'Y', '10', '1000x1000', NULL, ?)").run(now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (20, 'P', '20', '1000x1000', 'p0', ?)").run(now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (20, 'P', '20', '1000x1000', 'p1', ?)").run(now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (20, 'P', '20', '1000x1000', NULL, ?)").run(now);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site, released_at) VALUES (?, 'Y', 10, 1, 'released', ?, 0, ?)").run(oldRound, now, now);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site, released_at) VALUES (?, 'P', 20, 1, 'partial_released', ?, 0, ?)").run(oldRound, now, now);

  // 新站作品:
  // 30 (P 有 p0/p1), 40 (P 仅有 null pageKey → 无有效页，必须判未完成), 50 (TWITTER 无 work_version → 退化 [null])
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (30, 'P', '30', '1000x1000', 'p0', ?)").run(now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (30, 'P', '30', '1000x1000', 'p1', ?)").run(now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (40, 'P', '40', '1000x1000', NULL, ?)").run(now);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site) VALUES (?, 'P', 30, 1, 'gate_pending', ?, 1)").run(newRound, now);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site) VALUES (?, 'P', 40, 1, 'gate_pending', ?, 1)").run(newRound, now);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site) VALUES (?, 'TWITTER', 50, 1, 'gate_pending', ?, 1)").run(newRound, now);

  const savePair = (a, b, state = 'completed', reason = null) => {
    const n = normalizePair({ workId: a.w, pageKey: a.p, peerWorkId: b.w, peerPageKey: b.p });
    db.prepare(
      `INSERT INTO similarity_pair (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, reason, created_at)
       VALUES (1, NULL, ?, ?, ?, ?, ?, ?, 'admission', ?, ?)`,
    ).run(n.leftPage.workId, n.leftPage.pageKey, n.rightPage.workId, n.rightPage.pageKey, state === 'completed' ? 'no_match' : null, state, reason, now);
  };

  // 为 30(p0,p1) 补齐与 10(null)、20(p0)、20(p1)，其中一条用 failed+cover_unavailable
  savePair({ w: 30, p: 'p0' }, { w: 10, p: null }, 'completed');
  savePair({ w: 30, p: 'p0' }, { w: 20, p: 'p0' }, 'failed', 'cover_unavailable');
  savePair({ w: 30, p: 'p0' }, { w: 20, p: 'p1' }, 'completed');
  savePair({ w: 30, p: 'p1' }, { w: 10, p: null }, 'completed');
  savePair({ w: 30, p: 'p1' }, { w: 20, p: 'p0' }, 'completed');
  savePair({ w: 30, p: 'p1' }, { w: 20, p: 'p1' }, 'completed');

  // 为 50(null) 补齐前两条，但与 20(p1) 落 failed+network_error（不算已解决！）
  savePair({ w: 50, p: null }, { w: 10, p: null }, 'completed');
  savePair({ w: 50, p: null }, { w: 20, p: 'p0' }, 'completed');
  savePair({ w: 50, p: null }, { w: 20, p: 'p1' }, 'failed', 'network_error');

  const gate = createNewSiteSimilarityGate({ db });
  const works = [
    { work_id: 30, source: 'P' },
    { work_id: 40, source: 'P' },
    { work_id: 50, source: 'TWITTER' },
  ];
  assert.deepEqual([...gate.listIncompleteWorkIds({ artistId: 1, works })].sort((a, b) => a - b), [40, 50]);

  // 把 50 与 20(p1) 更新为 completed 后，50 立即转完成（无陈旧缓存）
  const n50 = normalizePair({ workId: 50, pageKey: null, peerWorkId: 20, peerPageKey: 'p1' });
  db.prepare(
    "UPDATE similarity_pair SET pair_state = 'completed', pair_result = 'no_match', reason = NULL WHERE work_id = ? AND ifnull(page_key,'') = ? AND peer_work_id = ? AND ifnull(peer_page_key,'') = ?",
  ).run(n50.leftPage.workId, n50.leftPage.pageKey ?? '', n50.rightPage.workId, n50.rightPage.pageKey ?? '');
  assert.deepEqual([...gate.listIncompleteWorkIds({ artistId: 1, works })], [40]);
  assert.equal(gate.listIncompleteWorkIds({ artistId: 1, works: [{ work_id: 30, source: 'P' }, { work_id: 50, source: 'TWITTER' }] }).size, 0);

  // 空 works / 无既有作品画师
  assert.equal(gate.listIncompleteWorkIds({ artistId: 1, works: [] }).size, 0);
  assert.equal(gate.listIncompleteWorkIds({ artistId: 999, works }).size, 0);
});

test('Rust gate.node 原生模块契约与非法入参负例', () => {
  const native = createRequire(import.meta.url)('../../../src/server/similarity/native/gate.node');
  const eWork = new Float64Array([10, 20]);
  const ePage = new Uint32Array([0, 1]);
  const nWork = new Float64Array([30, 30, 40]);
  const nPage = new Uint32Array([1, 2, 0]);
  const nOrd = new Uint32Array([0, 0, 1]);
  const wordsPerRow = 1;
  const bitset = new Uint32Array(3 * wordsPerRow);

  native.initSelf(eWork, ePage, nWork, nPage, bitset);
  // 模拟 (30,1)-(10,0), (20,1)-(30,1)（反向）, (30,2)-(10,0), (30,2)-(20,1)
  const pLW = new Float64Array([30, 20, 30, 30]);
  const pLP = new Uint32Array([1, 1, 2, 2]);
  const pRW = new Float64Array([10, 30, 10, 20]);
  const pRP = new Uint32Array([0, 1, 0, 1]);
  native.markPairs(eWork, ePage, nWork, nPage, pLW, pLP, pRW, pRP, bitset);

  const outFull = native.findIncomplete(bitset, nOrd, 2, 2, 0);
  assert.deepEqual([...outFull], [1]);
  const outFirst = native.findIncomplete(bitset, nOrd, 2, 2, 1);
  assert.deepEqual([...outFirst], [1]);

  // 负例：非法类型/维度不匹配必须抛 TypeError
  assert.throws(() => native.markPairs(new Uint8Array(8), ePage, nWork, nPage, pLW, pLP, pRW, pRP, bitset), TypeError);
  assert.throws(() => native.findIncomplete(bitset, nOrd, 2, 2), TypeError);
});
