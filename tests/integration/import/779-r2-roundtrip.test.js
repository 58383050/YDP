import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { orderWithClusters } from '../../../src/server/similarity/cluster.js';
import { savedBackup } from './_backup-import.js';
import { migrated } from './_database.js';

function backup(t, source, target) {
  const saved = savedBackup(t, source, target);
  return {
    file: saved.file,
    async importFile() {
      const { preview, status } = await saved.importFile();
      assert.equal(status.state, 'done', JSON.stringify({ status, preview }));
      assert.deepEqual(preview.conflicts, []);
      return preview.counts;
    },
  };
}

function addArtist(db) {
  db.exec(`INSERT INTO artist(id, status) VALUES (1, 'confirmed');
    INSERT INTO account(artist_id, platform, account_uid) VALUES (1, 'Y', '101');`);
}

for (const versionCount of [1, 2]) {
  test(`R2_REIMPORT_IDENTICAL_BACKUP preserves ${versionCount} keyless file-backed versions`, async t => {
    const source = migrated(t);
    const target = migrated(t);
    addArtist(source);
    // Force destination version IDs to differ from source IDs.
    createAdmission(target).admitSourceRecord({ source: 'Y', sourcePid: '99' }, { now: 1 });
    const { admitSourceRecord } = createAdmission(source);
    for (let i = 1; i <= versionCount; i++) {
      const { versionIds: [versionId] } = admitSourceRecord({ source: 'Y', sourcePid: '88' }, { now: 20 });
      source.prepare('INSERT INTO local_file(artist_id, rel_path, version_id, owned) VALUES (1, ?, ?, 1)')
        .run(`artist/file-${i}.png`, versionId);
    }
    const saved = backup(t, source, target);
    assert.deepEqual((await saved.importFile()).work_version, { added: versionCount, merged: 0 });
    const files = () => target.prepare('SELECT rel_path, version_id FROM local_file ORDER BY rel_path').all();
    const first = files();
    assert.equal(new Set(first.map(file => file.version_id)).size, versionCount);
    assert.deepEqual((await saved.importFile()).work_version, { added: 0, merged: versionCount });
    assert.deepEqual(files(), first);
    assert.equal(target.prepare("SELECT count(*) AS n FROM work_version WHERE source_pid = '88'").get().n, versionCount);
  });
}

test('R3_ACTIVE_CRAWL_BACKUP archives similarity without its transient crawl dependency', async t => {
  const source = migrated(t);
  const target = migrated(t);
  addArtist(source);
  source.exec(`INSERT INTO crawl_round(id,batch_id,kind,status,started_at)
      VALUES (1,'active','incremental','running',1);
    INSERT INTO similarity_round(artist_id,related_round_id,status,created_at)
      VALUES (1,1,'running',2);`);
  const saved = backup(t, source, target);
  await saved.importFile();
  const exported = new DatabaseSync(saved.file, { readOnly: true });
  try {
    assert.equal(exported.prepare('SELECT count(*) AS n FROM crawl_round').get().n, 0);
    assert.equal(exported.prepare('SELECT count(*) AS n FROM crawl_task').get().n, 0);
    assert.equal(exported.prepare('SELECT related_round_id FROM similarity_round').get().related_round_id, null);
  } finally {
    exported.close();
  }
  assert.equal(target.prepare('SELECT related_round_id FROM similarity_round').get().related_round_id, null);
  assert.equal(source.prepare('SELECT related_round_id FROM similarity_round').get().related_round_id, 1);
  assert.equal(source.prepare('SELECT status FROM crawl_round').get().status, 'running');
});

for (const createdAt of [400, 100]) {
  test(`R3_DISTINCT_ROUNDS_COLLAPSE preserves independent rounds and deduplicates a repeat import (second timestamp ${createdAt})`, async t => {
    const source = migrated(t);
    const target = migrated(t);
    addArtist(source);
    const { admitSourceRecord } = createAdmission(source);
    const first = admitSourceRecord({ source: 'Y', sourcePid: '810' }, { now: 10 });
    const second = admitSourceRecord({ source: 'Y', sourcePid: '820' }, { now: 20 });
    source.exec(`INSERT INTO crawl_round(id,batch_id,kind,status,started_at)
        VALUES (1,'active','incremental','running',300);
      INSERT INTO similarity_round(id,artist_id,related_round_id,status,created_at,completed_at)
        VALUES (1,1,NULL,'completed',100,200), (2,1,1,'running',${createdAt},NULL);
      INSERT INTO similarity_round_page(round_id,work_id)
        VALUES (1,${first.workId}), (2,${second.workId});`);
    const saved = backup(t, source, target);
    const readRounds = () => target.prepare(`SELECT r.id, r.related_round_id, r.created_at, r.status, s.source_pid
      FROM similarity_round r JOIN similarity_round_page p ON p.round_id = r.id
      JOIN work_source s ON s.work_id = p.work_id ORDER BY s.source_pid`).all();
    assert.deepEqual((await saved.importFile()).similarity_round, { added: 2, merged: 0 });
    const imported = readRounds();
    assert.notEqual(imported[0].id, imported[1].id);
    assert.deepEqual(imported.map(r => [r.related_round_id, r.created_at, r.status, r.source_pid]),
      [[null, 100, 'completed', '810'], [null, createdAt, 'running', '820']]);
    assert.deepEqual((await saved.importFile()).similarity_round, { added: 0, merged: 2 });
    assert.deepEqual(readRounds(), imported);
    assert.equal(target.prepare('SELECT count(*) AS n FROM similarity_round').get().n, 2);
  });
}

test('R4_REIMPORT_AFTER_PRODUCTION_RESUME keeps the completed round and expanded membership', async t => {
  const source = migrated(t);
  const target = migrated(t);
  addArtist(source);
  const { admitSourceRecord } = createAdmission(source);
  const first = admitSourceRecord({ source: 'Y', sourcePid: '810', resolution: '1000x1000' }, { now: 10 });
  const second = admitSourceRecord({ source: 'Y', sourcePid: '820', resolution: '1000x1000' }, { now: 20 });
  source.exec(`INSERT INTO crawl_round(id,batch_id,kind,status,started_at)
      VALUES (1,'active','incremental','running',300);
    INSERT INTO similarity_round(id,artist_id,related_round_id,status,created_at,completed_at)
      VALUES (1,1,NULL,'completed',100,200), (2,1,1,'running',100,NULL);
    INSERT INTO similarity_round_page(round_id,work_id)
      VALUES (1,${first.workId}), (2,${second.workId});`);
  const saved = backup(t, source, target);
  assert.deepEqual((await saved.importFile()).similarity_round, { added: 2, merged: 0 });
  const stores = createSimilarityStores(target, { clock: () => 500 });
  const cards = target.prepare('SELECT work_id AS workId, NULL AS pageKey FROM work_source ORDER BY work_id').all();
  const completionEvents = [];
  const runner = createSimilarityRunner({
    repository: stores.ports.runner,
    executor: { ensure: (pair, context) => stores.pairs.savePairFact({
      ...pair, ...context, pairResult: 'no_match', pairState: 'completed', pairOrigin: 'new',
    }) },
    publish: event => { if (event.kind === 'similarity-complete') completionEvents.push(event.roundId); },
    cardsOf: () => cards, orderOf: () => [], visibleArtistIdsOf: () => [1], roundSettledOf: () => false,
  });
  const rounds = () => target.prepare('SELECT id, status, completed_at FROM similarity_round ORDER BY id').all();
  const pages = () => target.prepare(`SELECT p.round_id, s.source_pid
    FROM similarity_round_page p JOIN work_source s USING(work_id) ORDER BY p.round_id,s.source_pid`).all();
  const [standalone, pending] = rounds();
  await runner.runPending({ artistId: 1 });
  const finished = rounds();
  const expanded = pages();
  assert.equal(finished[1].status, 'completed');
  assert.deepEqual(expanded.map(page => [page.round_id, page.source_pid]),
    [[standalone.id, '810'], [pending.id, '810'], [pending.id, '820']]);
  assert.deepEqual(completionEvents, [pending.id]);

  const repeated = await saved.importFile();
  const afterImport = rounds();
  const afterImportPages = pages();
  await runner.runPending({ artistId: 1 });
  assert.deepEqual({ counts: repeated.similarity_round, completionEvents },
    { counts: { added: 0, merged: 2 }, completionEvents: [pending.id] });
  assert.deepEqual(afterImport, finished);
  assert.deepEqual(afterImportPages, expanded);
});

test('reimport retains the same similarity round and its closed crawl association', async t => {
  const source = migrated(t);
  const target = migrated(t);
  addArtist(source);
  source.exec(`INSERT INTO crawl_round(id,batch_id,kind,status,started_at,ended_at)
      VALUES (1,'closed-empty','incremental','closed',1,2);
    INSERT INTO similarity_round(artist_id,related_round_id,status,created_at)
      VALUES (1,1,'completed',2);`);
  const saved = backup(t, source, target);
  assert.deepEqual((await saved.importFile()).similarity_round, { added: 1, merged: 0 });
  assert.deepEqual((await saved.importFile()).similarity_round, { added: 0, merged: 1 });
  assert.deepEqual(target.prepare(`SELECT c.batch_id FROM similarity_round s
    JOIN crawl_round c ON c.id = s.related_round_id`).all().map(row => row.batch_id), ['closed-empty']);
});

for (const crawlStatus of ['running', 'closed']) {
  test(`R5_OLD_CLUSTERS_ENTER_COMPLETED_ROUND keeps the final order (${crawlStatus} crawl)`, async t => {
    const source = migrated(t);
    const target = migrated(t);
    addArtist(source);
    const { admitSourceRecord } = createAdmission(source);
    const cards = [810, 820, 830, 840, 850].map(pid => ({
      workId: admitSourceRecord({ source: 'Y', sourcePid: String(pid), resolution: '1000x1000' }, { now: pid }).workId,
      pageKey: null,
    }));
    source.exec(`INSERT INTO crawl_round(id,batch_id,kind,status,started_at)
      VALUES (1,'cluster-source','incremental','running',100)`);
    const matching = new Set(['1:2', '3:4', '2:5', '3:5']);
    const runnerFor = (store, visibleCards, settled) => createSimilarityRunner({
      repository: store.ports.runner,
      executor: { ensure: (pair, context) => {
        const key = [pair.workId, pair.peerWorkId].sort((a, b) => a - b).join(':');
        return store.pairs.savePairFact({ ...pair, ...context, pairResult: matching.has(key) ? 'match' : 'no_match',
          pairState: 'completed', pairOrigin: 'new' });
      } },
      publish: () => {}, cardsOf: () => visibleCards, orderOf: () => [],
      visibleArtistIdsOf: () => [1], roundSettledOf: () => settled,
    });
    const sourceStore = createSimilarityStores(source, { clock: () => 200 });
    const initialCards = cards.slice(0, 4);
    const { roundId } = sourceStore.rounds.startRound({ artistId: 1, cards: initialCards, relatedRoundId: 1 });
    await runnerFor(sourceStore, initialCards, false).runPending({ artistId: 1 });
    const clusterMembers = (store, id) => store.clusters.listClusters(id)
      .map(cluster => cluster.members.map(member => member.workId).sort((a, b) => a - b));
    assert.deepEqual(clusterMembers(sourceStore, roundId), [[1, 2], [3, 4]]);
    if (crawlStatus === 'closed') source.exec("UPDATE crawl_round SET status = 'closed', ended_at = 300");

    const saved = backup(t, source, target);
    const targetStore = createSimilarityStores(target, { clock: () => 400 });
    assert.deepEqual((await saved.importFile()).similarity_cluster, { added: 2, merged: 0 });
    assert.deepEqual((await saved.importFile()).similarity_cluster, { added: 0, merged: 2 });
    await runnerFor(targetStore, cards, true).runPending({ artistId: 1 });
    const finished = targetStore.rounds.getLatestCompletedRound(1);
    const id = finished.roundId;
    assert.deepEqual(clusterMembers(targetStore, id), [[1, 2, 3, 4, 5]]);

    const dependentTables = ['similarity_round_page', 'similarity_pair', 'similarity_cluster', 'similarity_cluster_member'];
    const readDependents = () => dependentTables.map(table => target.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
    const finalFacts = readDependents();
    const repeated = await saved.importFile();
    const finalClusters = targetStore.clusters.listClusters(id);
    const order = orderWithClusters(cards.map((card, i) => ({ card, key: { postedAt: i } })),
      finalClusters, { postedAtOfPage: () => 0 }).map(entry => entry.card.workId);
    assert.deepEqual(order, [1, 2, 3, 4, 5]);
    assert.deepEqual(clusterMembers(targetStore, id), [[1, 2, 3, 4, 5]]);
    assert.deepEqual(readDependents(), finalFacts);
    assert.deepEqual(repeated.similarity_round, { added: 0, merged: 1 });
    for (const table of dependentTables) {
      assert.equal(repeated[table], undefined, table);
    }
  });
}
