// CLOSING-27：核对副本上的发布不变量（GM-325：partial 只出现在自身仍有残留的画师）。
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(process.argv[2], { readOnly: true });
const all = (sql, ...args) => db.prepare(sql).all(...args);

const partialWithoutOwnPending = all(
  `SELECT COUNT(*) AS n FROM crawl_work p
    WHERE p.release_state = 'partial_released'
      AND NOT EXISTS (SELECT 1 FROM crawl_work g
                       WHERE g.round_id = p.round_id AND g.artist_id = p.artist_id
                         AND g.release_state = 'gate_pending')`,
)[0].n;
const releasedWithOwnPending = all(
  `SELECT COUNT(*) AS n FROM crawl_work r
    WHERE r.release_state = 'released'
      AND EXISTS (SELECT 1 FROM crawl_work g
                   WHERE g.round_id = r.round_id AND g.artist_id = r.artist_id
                     AND g.release_state = 'gate_pending')`,
)[0].n;
console.log('partial_without_own_pending:', partialWithoutOwnPending);
console.log('released_with_own_pending:', releasedWithOwnPending);
db.close();
