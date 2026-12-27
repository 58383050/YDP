import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const probe = 'D:/tmp/r275-l2-runner/tmp/b5-probe-3';
fs.mkdirSync(probe, { recursive: true });
const lab = 'D:/tmp/r275-l2-runner/tmp/pure-rust-parity-target/release/r275-lab.exe';
const migrations = 'D:/program files/tools/codeg-YDP/src/server/db/migrations';

if (!fs.existsSync(path.join(probe, 'sample.db'))) {
  execFileSync(lab, ['seed', migrations], { cwd: probe, encoding: 'utf8' });
}
const db = new DatabaseSync(path.join(probe, 'sample.db'));
db.exec(`INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter','{"enabled":true,"root":{"kind":"cmp","axis":"height","op":"gte","value":900}}');
INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
VALUES(1,'Y','1','1800x899',1),(2,'Y','2',NULL,1),(3,'Y','3','400x900',1);`);
console.log('versions', JSON.stringify(db.prepare(
  'SELECT id,work_id,source,source_pid,resolution FROM work_version ORDER BY id',
).all()));
db.close();

for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
  const actions = ['open', `visible=Y ${n}`];
  let r;
  try {
    r = execFileSync(lab, ['headless', ...actions], { cwd: probe, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    r = `${error.stdout ?? ''}\n${error.stderr ?? ''}`;
  }
  console.log(`--- ${actions.join(' ')} ---`);
  console.log(r.split(/\r?\n/).filter(Boolean).slice(-1)[0]);
}
