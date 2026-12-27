import { workerData } from 'node:worker_threads';
import { DatabaseSync } from 'node:sqlite';

const database = new DatabaseSync(workerData, { enableDoubleQuotedStringLiterals: false, timeout: 5000 });
try {
  database.exec('VACUUM');
} finally {
  database.close();
}
