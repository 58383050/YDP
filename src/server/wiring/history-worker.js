import { once } from 'node:events';
import { workerData, parentPort } from 'node:worker_threads';
import { openDatabase } from '../db.js';
import { storedCircleRows } from '../platform/works/metadata.js';

// PASSIVE checkpoint needs a writable handle. The scan itself cannot mutate
// business data and releases its WAL snapshot before waiting for the writer.
const db = openDatabase(workerData.historyFile);
let rows;
try {
  db.exec('PRAGMA wal_checkpoint(PASSIVE); PRAGMA query_only = ON');
  rows = storedCircleRows(db);
} finally {
  db.close();
}

for (let i = 0; i < rows.length; i += 16) {
  parentPort.postMessage(rows.slice(i, i + 16));
  await once(parentPort, 'message');
}
