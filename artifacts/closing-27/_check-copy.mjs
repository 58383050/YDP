import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(process.argv[2] ?? 'artifacts/closing-27/dbcopy/r275.db', { readOnly: true });
const all = (sql, ...args) => db.prepare(sql).all(...args);

console.log('round:', JSON.stringify(all('SELECT id, status, ended_at FROM crawl_round')));
console.log('work:', JSON.stringify(all(
  'SELECT release_state, settlement, COUNT(*) AS n FROM crawl_work GROUP BY release_state, settlement',
)));
console.log('task:', JSON.stringify(all('SELECT status, COUNT(*) AS n FROM crawl_task GROUP BY status')));
console.log('artist5:', JSON.stringify(all('SELECT id, status FROM artist WHERE id = 5')));
console.log('accounts5:', JSON.stringify(all(
  'SELECT platform, account_uid, binding_origin FROM account WHERE artist_id = 5',
)));
console.log('hong_bai released:', JSON.stringify(all(
  `SELECT COUNT(*) AS n FROM crawl_work w
     JOIN artist_name n ON n.artist_id = w.artist_id
    WHERE n.name = 'hong_bai' AND w.release_state IN ('released', 'partial_released')`,
)));
db.close();
