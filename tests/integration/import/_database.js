import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';

export function migrated(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);
  return db;
}
