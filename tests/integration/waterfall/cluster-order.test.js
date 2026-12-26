// B05 M5 集成：相似簇排序进入权威全序（seq 675—682，GM-015/031/032/033/034/136 判据回原件）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { buildClusters } from '../../../src/server/similarity/cluster.js';

test('675/676 簇块优先于非簇条目（服务端全序消费簇投影）', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'ClusterOrder', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('co-675', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const addWork = (pid, postedAt, pages = 0) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', ?, 'available', NULL, ?)")
      .run(workId, String(pid), postedAt);
    if (pages > 0) {
      for (let i = 0; i < pages; i += 1) {
        db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '800x600', ?, ?)")
          .run(workId, String(pid), `p${i}`, baseTs);
      }
    } else {
      db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '800x600', NULL, ?)")
        .run(workId, String(pid), baseTs);
    }
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)")
      .run(roundId, workId, artistId, baseTs);
    return workId;
  };
  const w1 = addWork('1', 100, 2);
  addWork('2', 50);
  addWork('3', 200);

  const simRoundId = Number(
    db.prepare(
      "INSERT INTO similarity_round (artist_id, status, related_round_id, created_at, completed_at, completed_seq, reordered) VALUES (?, 'completed', ?, ?, ?, 1, 0)",
    ).run(artistId, roundId, baseTs, baseTs).lastInsertRowid,
  );
  const clusterId = Number(
    db.prepare("INSERT INTO similarity_cluster (round_id, artist_id, anchor_work_id, anchor_page_key) VALUES (?, ?, ?, 'p0')")
      .run(simRoundId, artistId, w1).lastInsertRowid,
  );
  db.prepare("INSERT INTO similarity_cluster_member (cluster_id, work_id, page_key, qualified_new) VALUES (?, ?, 'p0', 1)").run(clusterId, w1);
  db.prepare("INSERT INTO similarity_cluster_member (cluster_id, work_id, page_key, qualified_new) VALUES (?, ?, 'p1', 1)").run(clusterId, w1);
  db.prepare(
    "INSERT INTO similarity_pair (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, created_at) VALUES (?, ?, ?, 'p0', ?, 'p1', 'match', 'completed', 'new', ?)",
  ).run(artistId, simRoundId, w1, w1, baseTs);
  db.close();

  const res = await srv.request('GET', '/api/waterfall?strict=lenient');
  assert.equal(res.status, 200);
  const order = res.body.items.map((c) => `${c.workId}|${c.pageKey ?? 'null'}`);
  const p0Index = order.indexOf(`${w1}|p0`);
  const p1Index = order.indexOf(`${w1}|p1`);
  assert.equal(Math.abs(p0Index - p1Index), 1); // 簇块连续
  assert.equal(order.length, 4); // w1 两页 + w2 + w3
});

// 说明：本用例验证纯聚簇函数 buildClusters 对跨画师 match 事实的过滤语义（无 HTTP 入口），故保留原验证。
test('675 跨画师两页直接 match 不合簇（不跨画师比较）', (t) => {
  const env = createWaterfallEnv(t);
  const similarity = createSimilarityStores(env.db, { clock: env.clock });
  const a1 = env.seed.artist({});
  const a2 = env.seed.artist({});
  const round = env.seed.round();
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100 });
  const w2 = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 100 });
  env.seed.release({ roundId: round.id, artistId: a1, source: 'Y', workId: w1 });
  env.seed.release({ roundId: round.id, artistId: a2, source: 'Y', workId: w2 });
  const simRound = similarity.rounds.startRound({
    artistId: a1,
    cards: env.repository.cardsOf(a1),
    relatedRoundId: round.id,
  });
  similarity.pairs.savePairFact({
    artistId: a1, roundId: simRound.roundId,
    workId: w1, pageKey: null, peerWorkId: w2, peerPageKey: null,
    pairResult: 'match', pairState: 'completed', pairOrigin: 'new',
  });
  const pages = similarity.rounds.listRoundPages(simRound.roundId);
  const facts = similarity.pairs.listPairFacts(simRound.roundId);
  const clusters = buildClusters({ artistId: a1, pages, pairFacts: facts });
  assert.equal(clusters.length, 0);
});
