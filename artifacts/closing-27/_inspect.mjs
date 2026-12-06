import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('.data/r275.db', { readOnly: true });
const all = (sql, ...args) => db.prepare(sql).all(...args);

console.log('--- schemas ---');
for (const name of ['artist', 'account', 'binding_candidate', 'identity_event', 'work', 'work_source',
  'local_file', 'artist_folder', 'crawl_round', 'crawl_work', 'crawl_task', 'crawl_task_event']) {
  const row = all("SELECT sql FROM sqlite_master WHERE type='table' AND name = ?", name)[0];
  console.log(`${name}: ${row?.sql}`);
}

console.log('\n--- artist_name 2gong ---');
console.log(all("SELECT * FROM artist_name WHERE name LIKE '%2gong%' OR name LIKE '%9ujin%'"));

console.log('\n--- artist 2gong ---');
console.log(all("SELECT id, status, source_names FROM artist WHERE id IN (SELECT artist_id FROM artist_name WHERE name LIKE '%2gong%' OR name LIKE '%9ujin%')"));

console.log('\n--- accounts ---');
console.log(all("SELECT id, artist_id, platform, account_uid, display_name, binding_origin, status FROM account WHERE artist_id IN (SELECT artist_id FROM artist_name WHERE name LIKE '%2gong%' OR name LIKE '%9ujin%')"));

console.log('\n--- candidates ---');
console.log(all("SELECT * FROM binding_candidate WHERE artist_id IN (SELECT artist_id FROM artist_name WHERE name LIKE '%2gong%' OR name LIKE '%9ujin%')"));

console.log('\n--- events ---');
console.log(all("SELECT id, kind, subject, detail, at FROM identity_event WHERE subject = 'artist:5' OR detail LIKE '%artist:5%' ORDER BY id"));

console.log('\n--- local files artist 5 ---');
console.log(all("SELECT * FROM local_file WHERE artist_id = 5"));

console.log('\n--- folder artist 5 ---');
console.log(all("SELECT * FROM artist_folder WHERE artist_id = 5"));

console.log('\n--- work_source for those ---');
console.log(all("SELECT * FROM work_source WHERE source = 'D' AND source_pid IN ('10704654','10704709')"));

console.log('\n--- hong_bai artist ---');
console.log(all("SELECT a.id, a.status, n.name FROM artist a JOIN artist_name n ON n.artist_id = a.id WHERE n.name LIKE '%hong_bai%'"));

console.log('\n--- crawl rounds ---');
console.log(all('SELECT * FROM crawl_round'));

console.log('\n--- crawl work states ---');
console.log(all('SELECT round_id, release_state, settlement, COUNT(*) AS n FROM crawl_work GROUP BY round_id, release_state, settlement'));

console.log('\n--- task states ---');
console.log(all('SELECT round_id, status, COUNT(*) AS n FROM crawl_task GROUP BY round_id, status'));

console.log('\n--- tables containing 10704654 / 237869 ---');
for (const { name } of all("SELECT name FROM sqlite_master WHERE type='table'")) {
  let rows;
  try {
    rows = all(`SELECT * FROM "${name}"`);
  } catch {
    continue;
  }
  const hit = rows.filter((row) => JSON.stringify(row).includes('10704654') || JSON.stringify(row).includes('237869'));
  if (hit.length > 0) console.log(name, hit.length, JSON.stringify(hit).slice(0, 800));
}

db.close();
