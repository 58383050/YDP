import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { parseFileWork } from '../../src/server/library/naming.js';

const db = new DatabaseSync(fileURLToPath(new URL('../../.data/r275.db', import.meta.url)), { readOnly: true });
try {
  db.exec('PRAGMA query_only = ON; BEGIN;');
  const pending = db.prepare("SELECT id FROM artist WHERE status = 'pending_identity'").all();
  const files = db.prepare('SELECT rel_path FROM local_file WHERE artist_id = ? AND present = 1');
  const perSource = { D: 0, P: 0, Y: 0 };
  let matched = 0;
  for (const { id } of pending) {
    const sources = new Set();
    for (const file of files.iterate(id)) {
      const work = parseFileWork(path.basename(file.rel_path));
      if (work) sources.add(work.source);
    }
    if (sources.size > 0) matched++;
    for (const source of sources) perSource[source]++;
  }
  console.log(JSON.stringify({ pending: pending.length, matched, unmatched: pending.length - matched, ...perSource }));
} finally {
  db.close();
}
