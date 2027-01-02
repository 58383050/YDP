import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openDatabase, migrate, withTransaction } from '../../../src/server/db.js';
import { checkBackup } from '../../../src/server/backup/check.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { planImport } from '../../../src/server/import/plan.js';
import { mergeImport } from '../../../src/server/import/merge.js';
import { createNewSiteSimilarityGate } from '../../../src/server/similarity/new-site-gate.js';
import { comparePair } from '../../../src/server/similarity/comparator.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

function library(t) {
  const dir = mkdtempSync(join(tmpdir(), 'r275-matrix-'));
  const file = join(dir, 'fixture.sqlite');
  let db;
  t.after(() => {
    db?.close();
    rmSync(dir, { recursive: true, force: true });
  });
  function reopen() {
    db?.close();
    db = openDatabase(file);
    migrate(db);
    return { db, ...createSimilarityStores(db) };
  }
  function size() {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    return statSync(file).size;
  }
  return { reopen, size, dir };
}

const fact = (workId, peerWorkId, extra) => ({
  artistId: 7, roundId: 11, pageKey: null, peerPageKey: null, workId, peerWorkId, pairState: 'completed',
  pairOrigin: 'new', pairResult: 'no_match', ...extra,
});

test('302/319 dense persistent history, incremental match and detail projection', t => {
  const lib = library(t);
  const { pairs } = lib.reopen();
  const before = lib.size();
  const n = Number(process.env.R275_MATRIX_PAGES ?? 450);
  const count = n * (n - 1) / 2;
  const start = performance.now();
  for (let i = 1; i < n; i++) {
    pairs.savePairFacts(Array.from({ length: i }, (_, j) => fact(j + 1, i + 1)));
  }
  const bytes = lib.size() - before;
  const cold = performance.now();
  const next = lib.reopen();
  const open = performance.now();
  assert.equal(next.pairs.getCompletedPairFact(fact(n, 1)).pairResult, 'no_match');
  next.pairs.savePairFact(fact(n, n + 1, { pairResult: 'match', roundId: 12 }));
  const read = performance.now();
  assert.equal(next.ports.read.effectiveClustersOf(7)[0].members.length, 2);
  assert.deepEqual(next.ports.read.effectiveClustersOf(8), []);
  t.diagnostic(JSON.stringify({ count, bytes, writeMs: cold-start, openMs: open-cold, detailMs: performance.now()-read }));
  assert.deepEqual(next.pairs.missingPairs([fact(1,n), fact(1,n+1)]), [fact(1,n+1)]);
  assert.ok(bytes < count * 16, 'dense history exceeds 16 bytes per pair');
  const half = Math.floor(n / 2);
  next.db.exec(`INSERT INTO artist(id,status) VALUES(7,'confirmed');
    INSERT INTO crawl_round(id,batch_id,kind,status,started_at) VALUES(1,'prior','incremental','closed',1);
    WITH RECURSIVE nums(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM nums WHERE n<${half})
    INSERT INTO work(id,created_at) SELECT n,1 FROM nums;
    INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,created_at,initial_site,released_at)
      SELECT 1,'Y',id,7,'released',1,0,1 FROM work`);
  const works = Array.from({ length:n-half }, (_,i) => ({ workId:i+half+1, source:'Y' }));
  for (const stage of ['first projection', 'reopened projection']) {
    const gate = createNewSiteSimilarityGate(lib.reopen());
    const begin = performance.now();
    assert.equal(gate.listIncompleteWorkIds({ artistId:7, works }).size, 0);
    const ms = performance.now() - begin;
    const files = readdirSync(lib.dir).map(name => [name, statSync(join(lib.dir,name)).size]);
    t.diagnostic(JSON.stringify({ stage, comparisons:half*works.length, ms, files }));
  }
});

test('302/320 rollback, terminal reuse, failed retry and page identity survive restart', t => {
  const lib = library(t);
  const { db, pairs } = lib.reopen();
  const page = fact(3, 3, { pageKey: 'p0', peerPageKey: 'p1', pairOrigin: 'admission' });
  assert.throws(() => withTransaction(db, () => {
    pairs.savePairFacts([page, fact(4,5)]);
    assert.ok(pairs.getCompletedPairFact(page));
    throw Error('cancel');
  }), /cancel/);
  assert.equal(pairs.getCompletedPairFact(page), null);
  pairs.recordPairFailure({ ...page, reason: 'cover_unavailable' });
  assert.equal(pairs.getCompletedPairFact(page), null);
  pairs.savePairFact({ ...page, roundId: 99 });
  pairs.savePairFact({ ...page, pairResult: 'match' });
  pairs.savePairFacts([fact(1,2), fact(4,5,{pairOrigin:'reused'}), fact(1,3,{pairResult:'match'})]);
  const store = lib.reopen().pairs;
  assert.equal(store.listPairFacts(11).length, 4);
  assert.deepEqual(store.listPairFacts(99), []);
  assert.equal(store.getCompletedPairFact({ ...page, pageKey:'p1',peerPageKey:'p0' }).pairOrigin, 'admission');
  assert.equal(store.getCompletedPairFact(fact(4,5)).pairOrigin, 'reused');
  assert.equal(store.listCompletedPairFacts(7,{matchesOnly:true}).length, 1);
  assert.equal([...store.listCompletedPairFacts(7,{batchSize:2})].length, 4);
});


test('83–85 an interior hole blocks only that work until retry or permanent absence', t => {
  const lib = library(t);
  const { db, pairs } = lib.reopen();
  db.exec(`INSERT INTO artist(id,status) VALUES(7,'confirmed');
    INSERT INTO crawl_round(id,batch_id,kind,status,started_at) VALUES(1,'prior','incremental','closed',1);
    WITH RECURSIVE nums(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM nums WHERE n<70)
    INSERT INTO work(id,created_at) SELECT n,1 FROM nums;
    INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,created_at,initial_site,released_at)
      SELECT 1,'Y',id,7,'released',1,0,1 FROM work`);
  const works = Array.from({ length: 40 }, (_, i) => ({ workId: i + 100, source: 'Y' }));
  const hole = fact(41, 120);
  for (const { workId } of works) {
    pairs.savePairFacts(Array.from({ length: 70 }, (_, i) => fact(i + 1, workId))
      .filter(p => p.workId !== hole.workId || p.peerWorkId !== hole.peerWorkId));
  }
  const cold = lib.reopen();
  const gate = createNewSiteSimilarityGate({ db: cold.db });
  const missing = stopAtFirst => [...gate.listIncompleteWorkIds({ artistId: 7, works, stopAtFirst })];
  assert.deepEqual(missing(false), [120]);
  cold.pairs.recordPairFailure({ ...hole, reason: 'cover_pending' });
  assert.deepEqual(missing(true), [120]);
  cold.pairs.recordPairFailure({ ...hole, reason: 'cover_unavailable' });
  assert.deepEqual(missing(false), []);
  assert.equal(cold.pairs.getCompletedPairFact(hole), null);
  cold.pairs.savePairFact(hole);
  assert.deepEqual(missing(true), []);
});

test('773/781 backup, preview and import remap both page identities', t => {
  const lib = library(t);
  const { db, pairs } = lib.reopen();
  db.exec(`INSERT INTO artist(id,status) VALUES(7,'confirmed');
    INSERT INTO work(id,created_at) VALUES(10,1),(20,2);
    INSERT INTO similarity_round(id,artist_id,created_at) VALUES(11,7,1)`);
  pairs.savePairFact(fact(10,20));
  const backup = createBackup({ db, backupDir: join(lib.dir, 'backup') });
  assert.equal(checkBackup({ file:backup.file }).tables.similarity_pair, 1);
  const target = library(t).reopen();
  target.db.exec('INSERT INTO work(id,created_at) VALUES(30,1)');
  const { rows, preview } = planImport({ db: target.db, file: backup.file });
  assert.deepEqual(preview.conflicts, []);
  assert.equal(preview.counts.similarity_pair.added, 1);
  assert.deepEqual(mergeImport(target.db, rows), preview.counts);
  assert.equal(target.pairs.getCompletedPairFact(fact(32,31)).pairOrigin, 'new');
  assert.equal(target.pairs.getCompletedPairFact(fact(10,20)), null);
});

test('064 upgrade preserves historical facts and failed row ownership', t => {
  const lib = library(t);
  const db = openDatabase(join(lib.dir, 'old.sqlite'));
  try {
    db.exec(`PRAGMA user_version=64;
      CREATE TABLE crawl_work(id INTEGER PRIMARY KEY, round_id INTEGER, artist_id INTEGER, release_state TEXT);
      CREATE TABLE crawl_task(id INTEGER PRIMARY KEY, round_id INTEGER, artist_id INTEGER, scope TEXT, status TEXT);
      CREATE TABLE crawl_task_event(id INTEGER PRIMARY KEY, task_id INTEGER, kind TEXT, detail_json TEXT);
      CREATE TABLE work_meta(work_id INTEGER PRIMARY KEY, tags_json TEXT);
      CREATE TABLE similarity_pair(artist_id,round_id,work_id,page_key,peer_work_id,peer_page_key,
        pair_result,pair_state,pair_origin,reason,created_at);
      INSERT INTO similarity_pair VALUES(7,11,1,NULL,3,NULL,'no_match','completed','admission',NULL,99),
        (7,11,1,NULL,2,NULL,'match','completed','new',NULL,100),
        (7,11,1,NULL,4,NULL,NULL,'failed','new','cover_pending',101)`);
    migrate(db);
    const { pairs } = createSimilarityStores(db);
    assert.equal(pairs.getCompletedPairFact(fact(3,1)).pairOrigin, 'admission');
    assert.equal(pairs.listPairFacts(11, { matchesOnly:true }).length, 1);
    pairs.savePairFact(fact(1,4,{ roundId:12 }));
    migrate(db);
    assert.equal(pairs.listPairFacts(11).length, 3);
    assert.equal(pairs.listPairFacts(12).length, 0);
  } finally {
    db.close();
  }
});


test('300/302/320 a restored round only compares the missing pair across projection bands', async t => {
  const lib = library(t);
  const { pairs, rounds } = lib.reopen();
  const cards = Array.from({ length: 270 }, (_, i) => ({ workId:i+1 }));
  rounds.startRound({ artistId:7, cards });
  for (const { workId } of cards.slice(1)) {
    pairs.savePairFacts(Array.from({ length:workId-1 }, (_, j) => fact(j+1,workId))
      .filter(p => p.workId !== 256 || p.peerWorkId !== 269));
  }
  const restored = lib.reopen();
  const compared = [];
  const runner = createSimilarityRunner({
    repository:restored.ports.runner, cardsOf:() => cards, orderOf:() => [], publish() {},
    executor:{ async ensure(pair) {
      compared.push([pair.workId,pair.peerWorkId]);
      restored.pairs.savePairFact(fact(pair.workId,pair.peerWorkId));
    } },
  });
  await runner.runPending({ artistId:7 });
  assert.deepEqual(compared, [[256,269]]);
  assert.equal(restored.rounds.getLatestCompletedRound(7).completedSeq, 1);
});


test('085 threshold boundaries survive persistence and match filtering', t => {
  const lib = library(t);
  const { pairs } = lib.reopen();
  const direct = { phashDistance:10, dhashRate:0.2, correlation:0.94, colorDifference:0.12 };
  const aligned = { eligible:true, correlation:0.965, edgeDifference:0.18, colorDifference:0.08 };
  const miss = { ...direct, phashDistance:11 };
  const cases = [
    [100, direct, { eligible:false }, 'match'],
    [99, direct, aligned, 'no_match'],
    [100, miss, { eligible:false }, 'no_match'],
    [100, miss, aligned, 'match'],
    [100, miss, { ...aligned, edgeDifference:0.181 }, 'no_match'],
    [100, { ...direct, correlation:0.939 }, { eligible:false }, 'no_match'],
  ];
  for (const [i, [varianceMin,d,a,expected]] of cases.entries()) {
    const pairResult = comparePair({ varianceMin, direct:d, aligned:a });
    assert.equal(pairResult, expected);
    pairs.savePairFact(fact(1, i+2, { pairResult }));
  }
  const cold = lib.reopen().pairs;
  assert.deepEqual(cold.listCompletedPairFacts(7,{matchesOnly:true}).map(p => p.peerWorkId), [2,5]);
  cases.forEach((row,i) => assert.equal(cold.getCompletedPairFact(fact(i+2,1)).pairResult, row[3]));
});
