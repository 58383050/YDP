import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const target = process.argv[2] ?? 'artifacts/closing-27/dbcopy/r275.db';
fs.mkdirSync(path.dirname(target), { recursive: true });
const db = new DatabaseSync('.data/r275.db', { readOnly: true });
try {
  db.exec(`VACUUM INTO '${target}'`);
  console.log('snapshot ok:', target);
} catch (error) {
  console.log('snapshot failed:', error.message);
}
db.close();
