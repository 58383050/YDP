// B05 M5 相似域逐对事实持久化（similarity_pair 的唯一写者）。
// 只回答一个问题：页对事实——无序键规范化、落账（完成／失败）与复用读取。
// 定序与页对键不在这里实现：唯一权威是 pairing.js 的 normalizePair／canonicalPairKey。
// 写读入参都是必要页对（necessaryPairs／planPairs 已排除同页对），自配对因此无键可落。

import { withTransaction } from '../db.js';
import { normalizePair } from './pairing.js';

const COLUMNS = `work_id AS workId, page_key AS pageKey, peer_work_id AS peerWorkId, peer_page_key AS peerPageKey,
                 pair_result AS pairResult, pair_state AS pairState, pair_origin AS pairOrigin, reason`;

export function createPairStore(db, { clock = Date.now } = {}) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);

  function savePairFact(pair) {
    const n = normalizePair(pair);
    withTransaction(db, () => {
      const existing = one(
        `SELECT pair_state, pair_result FROM similarity_pair
          WHERE work_id = ? AND page_key IS ? AND peer_work_id = ? AND peer_page_key IS ?`,
        n.leftPage.workId, n.leftPage.pageKey, n.rightPage.workId, n.rightPage.pageKey,
      );
      if (existing && existing.pair_state === 'completed') return;
      run(
        `INSERT INTO similarity_pair
           (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, reason, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(work_id, ifnull(page_key, ''), peer_work_id, ifnull(peer_page_key, '')) DO UPDATE SET
           pair_result = excluded.pair_result,
           pair_state = excluded.pair_state,
           pair_origin = excluded.pair_origin,
           reason = excluded.reason`,
        pair.artistId, pair.roundId ?? null,
        n.leftPage.workId, n.leftPage.pageKey, n.rightPage.workId, n.rightPage.pageKey,
        pair.pairResult, pair.pairState, pair.pairOrigin, pair.reason ?? null, clock(),
      );
    });
  }

  function* history(artistId, batchSize) {
    const statement = db.prepare(`SELECT rowid, ${COLUMNS} FROM similarity_pair
      WHERE artist_id = ? AND pair_state = 'completed' AND rowid > ? ORDER BY rowid LIMIT ?`);
    let cursor = 0;
    for (;;) {
      const rows = statement.all(artistId, cursor, batchSize);
      yield* rows;
      if (rows.length < batchSize) return;
      cursor = rows.at(-1).rowid;
    }
  }

  const matches = matchesOnly => matchesOnly ? ` AND pair_result = 'match'` : '';
  return {
    listPairFacts(roundId, { matchesOnly } = {}) {
      return all(`SELECT ${COLUMNS} FROM similarity_pair WHERE round_id = ?${matches(matchesOnly)}`, roundId);
    },

    listCompletedPairFacts(artistId, { batchSize, matchesOnly } = {}) {
      if (batchSize) return history(artistId, batchSize);
      return all(
        `SELECT ${COLUMNS} FROM similarity_pair WHERE artist_id = ? AND pair_state = 'completed'${matches(matchesOnly)}`,
        artistId,
      );
    },

    getCompletedPairFact(pair) {
      const n = normalizePair(pair);
      const row = one(
        `SELECT ${COLUMNS} FROM similarity_pair
          WHERE work_id = ? AND page_key IS ? AND peer_work_id = ? AND peer_page_key IS ? AND pair_state = 'completed'`,
        n.leftPage.workId, n.leftPage.pageKey, n.rightPage.workId, n.rightPage.pageKey,
      );
      return row ?? null;
    },

    savePairFact,

    recordPairFailure(pair) {
      savePairFact({ ...pair, pairResult: null, pairState: 'failed' });
    },
  };
}
