import { workerData } from 'node:worker_threads';
import { openReader } from '../db.js';
import { serveReads } from './read-snapshot.js';
import { createReadView } from './view-snapshot.js';

// Import in parallel with startup. The writer creates profile tables before
// the first request, so open the snapshot connection only at that boundary.
serveReads(() => {
  const db = openReader(workerData.dbFile);
  const { sortedCards } = createReadView(db, workerData.libraryRoot);
  return { db, read: args => sortedCards(...args) };
});
