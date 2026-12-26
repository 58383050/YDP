import { serveReads } from './read-snapshot.js';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { workerData } from 'node:worker_threads';
import { createIdentityRepository } from '../identity/repository.js';
import { createDpyRepository } from '../dpy/repository.js';
import { createCrawlRepository } from '../crawl/repository.js';
import { createLibraryRepository } from '../library/repository.js';
import { createAdapterRegistry } from '../platform/adapters/registry.js';
import { readRotationAngle } from '../library/rotations.js';
import { createSimilarityStores } from '../similarity/repository.js';
import { createWaterfallSnapshotReader } from '../waterfall/domain.js';

const db = new DatabaseSync(workerData.dbFile, { readOnly:true, timeout:5000 });
const libraryRepo = createLibraryRepository(db);
const sortedCards = createWaterfallSnapshotReader({
  db, libraryRepo,
  identityRepo: createIdentityRepository(db),
  crawlRepo: createCrawlRepository(db),
  adapterRegistry: createAdapterRegistry(db),
  similarityRead: createSimilarityStores(db).ports.read,
  markers: createDpyRepository(db).listMarkers,
  rotAngleOf: rel => readRotationAngle(path.join(libraryRepo.getConfig()?.libraryRoot ?? workerData.libraryRoot, rel)),
});

serveReads(db, args => sortedCards(...args));
