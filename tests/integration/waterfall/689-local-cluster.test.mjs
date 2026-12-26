// 689 本地簇原图恢复、112 簇边界分页与锚点、649 缺失日期回退同作品有日期来源（真实进程/HTTP/SQLite 黑盒契约）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { createLibraryRoot: false });

function resetDb(srv) {
  const db = srv.openDb();
  db.exec(
    'DELETE FROM similarity_pair; DELETE FROM similarity_cluster_member; DELETE FROM similarity_cluster; DELETE FROM similarity_round_page; DELETE FROM similarity_round;'
    + 'DELETE FROM local_file; DELETE FROM crawl_work; DELETE FROM work_version; DELETE FROM work_source;'
    + 'DELETE FROM work; DELETE FROM crawl_round; DELETE FROM artist_selection; DELETE FROM artist_name; DELETE FROM artist;',
  );
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Cluster689', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('lc-689', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const seedWork = (source, sourcePid, postedAt, contentKey = null) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, 'available', NULL, ?)",
    ).run(workId, source, String(sourcePid), postedAt);
    const versionId = Number(
      db.prepare(
        "INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, ?, ?, '800x600', ?, NULL, ?)",
      ).run(workId, source, String(sourcePid), contentKey, baseTs).lastInsertRowid,
    );
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, ?, ?, ?, 'released', ?)",
    ).run(roundId, source, workId, artistId, baseTs);
    return { workId, versionId };
  };
  const addCluster = (seq, members, relatedRoundId = roundId) => {
    const simRoundId = Number(
      db.prepare(
        "INSERT INTO similarity_round (artist_id, status, related_round_id, created_at, completed_at, completed_seq, reordered) VALUES (?, 'completed', ?, ?, ?, ?, 0)",
      ).run(artistId, relatedRoundId, baseTs, baseTs, seq).lastInsertRowid,
    );
    const clusterId = Number(
      db.prepare('INSERT INTO similarity_cluster (round_id, artist_id, anchor_work_id, anchor_page_key) VALUES (?, ?, ?, NULL)')
        .run(simRoundId, artistId, members[0].workId).lastInsertRowid,
    );
    const ins = db.prepare('INSERT INTO similarity_cluster_member (cluster_id, work_id, page_key, qualified_new) VALUES (?, ?, NULL, ?)');
    for (const m of members) ins.run(clusterId, m.workId, m.qualifiedNew);
    // 同步落 completed match 事实，防止 GET /api/waterfall 触发实时相似轮重算时丢失簇关系。
    const insPair = db.prepare(
      "INSERT OR REPLACE INTO similarity_pair (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, created_at) VALUES (?, ?, ?, NULL, ?, NULL, 'match', 'completed', 'new', ?)",
    );
    for (let i = 1; i < members.length; i += 1) {
      insPair.run(artistId, simRoundId, members[0].workId, members[i].workId, baseTs);
    }
    return simRoundId;
  };
  return { db, artistId, roundId, seedWork, addCluster };
}

test('689 strict restores only clustered originals at the latest member, including same-byte peers', async () => {
  const srv = getServer();
  const { db, artistId, seedWork, addCluster } = resetDb(srv);
  const works = [10, 20, 30, 40].map((postedAt) => seedWork('D', postedAt, postedAt));
  const ids = works.map((w) => w.workId);
  for (const w of works.slice(2)) {
    db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, content_key, version_id) VALUES (?, ?, 1, 1, ?, ?)')
      .run(artistId, `${w.workId}.jpg`, String(w.workId).repeat(32), w.versionId);
  }
  addCluster(1, [
    { workId: ids[0], qualifiedNew: 1 },
    { workId: ids[2], qualifiedNew: 0 },
  ]);

  for (const identical of [false, true]) {
    if (identical) {
      db.prepare('UPDATE work_version SET content_key = ? WHERE work_id = ?').run(String(ids[2]).repeat(32), ids[0]);
    }
    const read = async (strict) => {
      const qs = strict == null ? '' : `?strict=${strict}`;
      const res = await srv.request('GET', `/api/waterfall${qs}`);
      assert.equal(res.status, 200);
      return res.body.items;
    };
    const cards = await read('strict');
    assert.deepEqual(await read('lenient'), cards, 'lenient 与 strict 同序');
    assert.deepEqual(cards.map((card) => card.workId), [ids[1], ids[0], ids[2]]);
    assert.equal(cards[2].clusterSize, 2);
    assert.equal(statusBadge(cards[2]).label, '原图已有');
    assert.equal((await read(null))[2].localOriginal, true);
    if (identical) {
      db.exec('DELETE FROM similarity_pair; DELETE FROM similarity_cluster_member; DELETE FROM similarity_cluster; DELETE FROM similarity_round_page; DELETE FROM similarity_round;');
      const repeated = await read('strict');
      assert.deepEqual(repeated.map((card) => card.workId), [ids[1], ids[0], ids[2]]);
      assert.equal(repeated[2].clusterSize, 2);
    }
  }
  db.close();
});

test('689 completed rounds keep the same cluster identity only for the same member pages', async () => {
  const srv = getServer();
  const { db, artistId, seedWork, addCluster } = resetDb(srv);
  const [a, b, c] = [10, 20, 30].map(pid => ({
    workId: seedWork('D', pid, pid).workId, qualifiedNew: 0,
  }));
  addCluster(1, [{ ...a, qualifiedNew: 1 }, b]);
  addCluster(2, [b, a], null);
  addCluster(3, [b, c], null);
  db.close();

  const res = await srv.request('GET', `/api/waterfall/similarity/rounds?artistId=${artistId}&afterCompletedSeq=0`);
  assert.equal(res.status, 200);
  const ids = res.body.rounds.map(round => round.clusters[0].id);
  assert.equal(ids.length, 3);
  assert.ok(ids[0]);
  assert.equal(ids[1], ids[0], 'anchor and newness may change between rounds');
  assert.notEqual(ids[2], ids[1], 'the anchor alone does not identify a group');
});

test('112 page boundary keeps a local group together and anchor seeks the same page', async () => {
  const srv = getServer();
  const { db, artistId, seedWork, addCluster } = resetDb(srv);
  const works = [];
  for (let i = 1; i <= 42; i += 1) {
    works.push(seedWork('D', i, i * 10));
  }
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, content_key, version_id) VALUES (?, ?, 1, 1, ?, ?)')
    .run(artistId, `${works[40].workId}.jpg`, 'c1'.repeat(16), works[40].versionId);
  addCluster(1, [
    { workId: works[39].workId, qualifiedNew: 1 },
    { workId: works[40].workId, qualifiedNew: 0 },
  ]);
  db.close();

  const head = (await srv.request('GET', '/api/waterfall?strict=strict')).body;
  assert.equal(head.items.length, 39);
  const next = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=${encodeURIComponent(head.viewId)}&version=${head.version}&page=2`,
  );
  assert.equal(next.status, 200);
  assert.deepEqual(next.body.items.map((card) => card.workId), [works[39].workId, works[40].workId, works[41].workId]);
  const anchored = (await srv.request('GET', `/api/waterfall?strict=strict&anchorWorkId=${works[39].workId}`)).body;
  assert.equal(anchored.anchor.page, 2);
});

test('649 missing Pixiv date uses dated publication of the same work before pagination', async () => {
  const srv = getServer();
  const { db, seedWork } = resetDb(srv);
  const early = seedWork('P', 12, null).workId;
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'D', '45', 'available', 10)")
    .run(early);
  const late = seedWork('D', 13, 20).workId;
  db.close();

  const res = await srv.request('GET', '/api/waterfall');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((c) => c.workId), [early, late]);
  assert.equal(res.body.items[0].postedAt, 10);
  assert.equal(res.body.items[1].postedAt, 20);
});
