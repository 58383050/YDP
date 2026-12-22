import { workerData, parentPort } from 'node:worker_threads';
import { openDatabase } from '../db.js';
import { readPortWindows } from '../crawl/port-history.js';
import { createCrawlRepository } from '../crawl/repository.js';
import { indexStoredCircles } from '../platform/works/metadata.js';
import { createSocietyServices } from '../identity/societies.js';
import { createIdentityRepository } from '../identity/repository.js';

const { historyFile, boundary } = workerData;
const db = openDatabase(historyFile);
try {
  db.exec('PRAGMA wal_checkpoint(PASSIVE)');
  const repo = createCrawlRepository(db);
  repo.interruptPendingRequests(boundary);
  parentPort.postMessage({
    latest: repo.latestObservationPerPort(boundary),
    lastNodes: repo.latestNodeRefPerPort({ boundary }),
    windows: readPortWindows(repo, boundary),
  });
  indexStoredCircles(db, createSocietyServices(createIdentityRepository(db)).onTags);
} finally {
  db.close();
}
