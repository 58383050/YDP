// B05 M5 相似域逐对事实持久化（similarity_pair 的唯一写者）。
// 只回答一个问题：页对事实——无序键规范化、落账（完成／失败）与复用读取。
// 定序与页对键不在这里实现：唯一权威是 pairing.js 的 normalizePair／canonicalPairKey。
// 写读入参都是必要页对（necessaryPairs／planPairs 已排除同页对），自配对因此无键可落。

import { withTransaction } from '../db.js';
import { createStatements } from '../db/statements.js';
import { createMatrix, denseRows, isDense } from './matrix.js';
import { normalizePair } from './pairing.js';

const COLUMNS = `work_id AS workId, page_key AS pageKey, peer_work_id AS peerWorkId, peer_page_key AS peerPageKey,
                 pair_result AS pairResult, pair_state AS pairState, pair_origin AS pairOrigin, reason`;

export function createPairStore(db, { clock = Date.now } = {}) {
  const { one, all, run } = createStatements(db);

  const matrix = createMatrix(db);
  function sparse(n) {
    return one(`SELECT rowid, artist_id, round_id, created_at, ${COLUMNS} FROM similarity_pair
      WHERE work_id=? AND ifnull(page_key,'')=? AND peer_work_id=? AND ifnull(peer_page_key,'')=?`,
    n.leftPage.workId, n.leftPage.pageKey ?? '', n.rightPage.workId, n.rightPage.pageKey ?? '');
  }

  function savePairFacts(facts) {
    withTransaction(db, () => {
      const writer = matrix.batch();
      for (const pair of facts) {
        const n = normalizePair(pair);
        const old = sparse(n);
        if (old?.pairState === 'completed' || writer.get(n)) continue;
        if (isDense(pair.pairState, pair.pairResult, pair.reason)) {
          writer.add(old?.artist_id ?? pair.artistId, n, pair.pairOrigin,
            old ? old.round_id : pair.roundId, old?.created_at ?? clock());
          if (old) run('DELETE FROM similarity_pair WHERE rowid=?', old.rowid);
        } else if (old) {
          run(`UPDATE similarity_pair SET pair_result=?,pair_state=?,pair_origin=?,reason=? WHERE rowid=?`,
            pair.pairResult, pair.pairState, pair.pairOrigin, pair.reason ?? null, old.rowid);
        } else {
          run(`INSERT INTO similarity_pair (artist_id,round_id,work_id,page_key,peer_work_id,peer_page_key,
            pair_result,pair_state,pair_origin,reason,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
          pair.artistId, pair.roundId ?? null, n.leftPage.workId, n.leftPage.pageKey,
          n.rightPage.workId, n.rightPage.pageKey, pair.pairResult, pair.pairState,
          pair.pairOrigin, pair.reason ?? null, clock());
        }
      }
      writer.flush();
    });
  }

  function completed(pair, reader) {
    const n = normalizePair(pair);
    const source = reader.get(n);
    if (source) return { ...n.leftPage, peerWorkId:n.rightPage.workId, peerPageKey:n.rightPage.pageKey,
      pairState:'completed', pairResult:'no_match', pairOrigin:source, reason:null };
    const row = sparse(n);
    if (row?.pairState !== 'completed') return null;
    const { rowid, artist_id, round_id, created_at, ...fact } = row;
    return fact;
  }

  function* dense(artistId, roundId) {
    for (const r of denseRows(db, artistId)) {
      if (roundId != null && roundId !== r.round_id) continue;
      yield { workId:r.work_id, pageKey:r.page_key, peerWorkId:r.peer_work_id, peerPageKey:r.peer_page_key,
        pairState:r.pair_state, pairResult:r.pair_result, pairOrigin:r.pair_origin, reason:r.reason };
    }
  }

  function* sparseHistory(artistId, batchSize, matchesOnly) {
    let cursor = 0;
    for (;;) {
      const rows = all(`SELECT rowid, ${COLUMNS} FROM similarity_pair WHERE artist_id=?
        AND pair_state='completed'${matches(matchesOnly)} AND rowid>? ORDER BY rowid LIMIT ?`,
      artistId, cursor, batchSize);
      yield* rows;
      if (rows.length < batchSize) return;
      cursor = rows.at(-1).rowid;
    }
  }

  function* history(artistId, batchSize, matchesOnly) {
    if (!matchesOnly) yield* dense(artistId);
    yield* sparseHistory(artistId, batchSize, matchesOnly);
  }

  const matches = flag => flag ? " AND pair_result='match'" : '';
  return {
    listPairFacts(roundId, { matchesOnly } = {}) {
      const rows = all(`SELECT ${COLUMNS} FROM similarity_pair WHERE round_id=?${matches(matchesOnly)}`, roundId);
      return matchesOnly || roundId == null ? rows : [...dense(null, roundId), ...rows];
    },

    listCompletedPairFacts(artistId, { batchSize, matchesOnly, membership } = {}) {
      if (membership) return { rows: sparseHistory(artistId, batchSize, false), matrix: matrix.snapshot(artistId) };
      if (batchSize) return history(artistId, batchSize, matchesOnly);
      const rows = all(`SELECT ${COLUMNS} FROM similarity_pair WHERE artist_id=?
        AND pair_state='completed'${matches(matchesOnly)}`, artistId);
      return matchesOnly ? rows : [...dense(artistId), ...rows];
    },

    missingPairs(pairs) {
      const reader = matrix.batch();
      return pairs.filter(pair => !completed(pair, reader));
    },
    getCompletedPairFact: pair => completed(pair, matrix.batch()),
    savePairFact: pair => savePairFacts([pair]),
    savePairFacts,
    recordPairFailure(pair) {
      savePairFacts([{ ...pair, pairResult: null, pairState: 'failed' }]);
    },
  };
}
