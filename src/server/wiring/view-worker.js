import { workerData } from 'node:worker_threads';
import { openReader } from '../db.js';
import { serveReads } from './read-snapshot.js';
import { createReadView } from './view-snapshot.js';

const db = openReader(workerData.dbFile);
const { sortedCards } = createReadView(db, workerData.libraryRoot);
serveReads(db, args => sortedCards(...args));
