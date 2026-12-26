import { workerData, parentPort } from 'node:worker_threads';
import { openDatabase } from '../db.js';
import { indexStoredCircles } from '../platform/works/metadata.js';
import { createSocietyServices } from '../identity/societies.js';
import { createIdentityRepository } from '../identity/repository.js';

const { historyFile } = workerData;
const db = openDatabase(historyFile);
try {
  db.exec('PRAGMA wal_checkpoint(PASSIVE)');
  parentPort.postMessage({});
  indexStoredCircles(db, createSocietyServices(createIdentityRepository(db)).onTags);
} finally {
  db.close();
}
