import { createPriorityResolver } from '../platform/priority.js';
import { createAccountHealthRepository } from '../account-health/repository.js';
import { createLibraryRepository } from '../library/repository.js';
import { createSocietyServices } from '../identity/societies.js';
import { createPlatformClientFactory } from './platform-clients.js';
import { listArtistPanel } from '../artist-panel/query.js';
import { DatabaseSync } from 'node:sqlite';
import { workerData } from 'node:worker_threads';
import { createIdentityRepository } from '../identity/repository.js';
import { createArtistCrawlRead } from '../crawl/artist-panel-read.js';
import { createArtistNewSiteRead } from '../waterfall/new-site-ack.js';
import { createCrawlRepository } from '../crawl/repository.js';
import { crawlFailureCards } from '../notifications/cards.js';
import { serveReads } from './read-snapshot.js';

const db = new DatabaseSync(workerData.dbFile, { readOnly:true, timeout:5000 });
const identity = createIdentityRepository(db);
const crawl = createCrawlRepository(db);
const panel = {
  health: createAccountHealthRepository(db),
  societies: createSocietyServices(identity),
  otherSourceKeys: createPriorityResolver(db).availableSources,
  originOf: createPlatformClientFactory(db).originOf,
  artistIdsForWork: createLibraryRepository(db).artistIdsForWork,
};
serveReads(db, kind => {
  if (kind === 'failures') return crawlFailureCards(crawl.listFailureChains());
  return listArtistPanel(identity, { ...panel, ...kind, crawlOf:createArtistCrawlRead(db), newSiteOf:createArtistNewSiteRead(db) });
});
