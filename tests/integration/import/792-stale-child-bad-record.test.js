import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { savedBackup } from './_backup-import.js';
import { migrated } from './_database.js';

const childTables = ['similarity_round_page', 'similarity_pair', 'similarity_cluster', 'similarity_cluster_member'];

// Imports a running similarity round, then optionally lets the target finish it.
async function importedRound(t, { targetCompleted }) {
  const source = migrated(t);
  const target = migrated(t);
  source.exec(`INSERT INTO artist(id, status) VALUES (1, 'confirmed');
    INSERT INTO account(artist_id, platform, account_uid) VALUES (1, 'Y', '101');
    INSERT INTO crawl_round(id,batch_id,kind,status,started_at,ended_at)
      VALUES (1,'closed-792','incremental','closed',1,2);
    INSERT INTO similarity_round(id,artist_id,related_round_id,status,created_at)
      VALUES (1,1,1,'running',3);`);
  const { admitSourceRecord } = createAdmission(source);
  const admit = pid => admitSourceRecord({ source: 'Y', sourcePid: pid, resolution: '1000x1000' }, { now: 10 }).workId;
  const first = admit('810');
  const second = admit('820');
  source.exec(`INSERT INTO similarity_round_page(round_id,work_id) VALUES (1,${first})`);
  assert.equal((await savedBackup(t, source, target).importFile()).status.state, 'done');
  if (targetCompleted) {
    const cards = target.prepare("SELECT work_id AS workId, NULL AS pageKey FROM work_source WHERE source_pid = '810'").all();
    await createSimilarityRunner({
      repository: createSimilarityStores(target, { clock: () => 400 }).ports.runner,
      executor: { ensure: () => assert.fail('a single card has no pair') },
      publish: () => {}, cardsOf: () => cards, orderOf: () => [],
      visibleArtistIdsOf: () => [1], roundSettledOf: () => true,
    }).runPending({ artistId: 1 });
  }
  assert.equal(target.prepare('SELECT status FROM similarity_round').get().status,
    targetCompleted ? 'completed' : 'running');
  return {
    source, target, first, second,
    // The next backup also carries an unrelated, valid work.
    async importWithUnrelatedWork() {
      admit('901');
      const result = await savedBackup(t, source, target).importFile();
      const unrelated = target.prepare("SELECT count(*) AS n FROM work_source WHERE source_pid = '901'").get().n;
      return { ...result, unrelated };
    },
  };
}

const badChildren = [
  {
    table: 'similarity_round_page',
    sql: () => 'INSERT INTO similarity_round_page(round_id,work_id) VALUES (1,999)',
    key: () => '1/999/',
  },
  {
    table: 'similarity_pair',
    sql: ({ second }) => `INSERT INTO similarity_pair
      (artist_id,round_id,work_id,peer_work_id,pair_result,pair_state,pair_origin,created_at)
      VALUES (1,1,999,${second},'match','completed','new',4)`,
    key: ({ second }) => `999//${second}/`,
  },
  {
    table: 'similarity_cluster',
    sql: () => 'INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id) VALUES (7,1,1,999)',
    key: () => 7,
  },
  {
    table: 'similarity_cluster_member',
    sql: ({ first }) => `INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id) VALUES (7,1,1,${first});
      INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES (7,999)`,
    key: () => '7/999/',
  },
];

for (const targetCompleted of [false, true]) {
  for (const bad of badChildren) {
    const targetState = targetCompleted ? 'completed' : 'running';
    test(`R6_BAD_STALE_CHILD a dangling ${bad.table} rolls back the import (${targetState} target)`, async t => {
      const round = await importedRound(t, { targetCompleted });
      round.source.exec(bad.sql(round));
      const { status, unrelated } = await round.importWithUnrelatedWork();
      assert.deepEqual({ state: status.state, error: status.error, badRecord: status.badRecord, unrelated },
        { state: 'failed', error: 'import_bad_record', badRecord: { table: bad.table, key: bad.key(round) }, unrelated: 0 });
    });
  }
}

test('R6_BAD_STALE_CHILD valid superseded children are skipped and the rest of the backup is imported', async t => {
  const round = await importedRound(t, { targetCompleted: true });
  const { source, target, first, second } = round;
  source.exec(`INSERT INTO similarity_round_page(round_id,work_id) VALUES (1,${second});
    INSERT INTO similarity_pair(artist_id,round_id,work_id,peer_work_id,pair_result,pair_state,pair_origin,created_at)
      VALUES (1,1,${first},${second},'match','completed','new',4);
    INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id) VALUES (7,1,1,${first});
    INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES (7,${first}), (7,${second});`);
  const readChildren = () => childTables.map(table => target.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
  const finalProjection = readChildren();
  const { preview, status, unrelated } = await round.importWithUnrelatedWork();
  assert.deepEqual({ state: status.state, conflicts: preview.conflicts, unrelated },
    { state: 'done', conflicts: [], unrelated: 1 });
  assert.deepEqual(readChildren(), finalProjection);
  for (const table of childTables) assert.equal(preview.counts[table], undefined, table);
});
