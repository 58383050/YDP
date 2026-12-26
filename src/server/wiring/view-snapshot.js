import path from 'node:path';
import { createIdentityRepository } from '../identity/repository.js';
import { createDpyRepository } from '../dpy/repository.js';
import { createCrawlRepository } from '../crawl/repository.js';
import { createLibraryRepository } from '../library/repository.js';
import { createAdapterRegistry } from '../platform/adapters/registry.js';
import { readRotationAngle } from '../library/rotations.js';
import { createSimilarityStores } from '../similarity/repository.js';
import { createWaterfallSnapshotReader } from '../waterfall/domain.js';
import { openReader, withReadSnapshot } from '../db.js';

export function createReadView(db, libraryRoot) {
  const libraryRepo = createLibraryRepository(db);
  return createWaterfallSnapshotReader({
    db, libraryRepo,
    identityRepo: createIdentityRepository(db),
    crawlRepo: createCrawlRepository(db),
    adapterRegistry: createAdapterRegistry(db),
    similarityRead: createSimilarityStores(db).ports.read,
    markers: createDpyRepository(db).listMarkers,
    rotAngleOf: rel => readRotationAngle(path.join(libraryRepo.getConfig()?.libraryRoot ?? libraryRoot, rel)),
  });
}

export function createDetailReader(config, signal) {
  // @state-holder Lazy per-server connection, released on shutdown or recovery.
  let reader;
  let preview;
  signal.addEventListener('abort', () => reader?.close(), { once: true });
  return (workId, pageKey) => {
    signal.throwIfAborted();
    reader ??= openReader(config.dbFile);
    preview ??= createReadView(reader, config.libraryRoot).previewFacts;
    return withReadSnapshot(reader, () => preview(workId, pageKey, { admitted: true }));
  };
}
