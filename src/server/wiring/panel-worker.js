import { createPriorityResolver } from '../platform/priority.js';
import { createAccountHealthRepository } from '../account-health/repository.js';
import { createLibraryRepository } from '../library/repository.js';
import { createSocietyServices } from '../identity/societies.js';
import { createPlatformClientFactory } from './platform-clients.js';
import { createReveal } from '../waterfall/reveal.js';
import { captureArtistPanel } from '../artist-panel/query.js';
import { openReader } from '../db.js';
import { workerData } from 'node:worker_threads';
import { createIdentityRepository } from '../identity/repository.js';
import { createArtistCrawlRead } from '../crawl/artist-panel-read.js';
import { createArtistNewSiteRead } from '../waterfall/new-site-ack.js';
import { createOpenFailureIndex } from '../crawl/open-failure-index.js';
import { serveReads } from './read-snapshot.js';

const db = openReader(workerData.dbFile);
const identity = createIdentityRepository(db);
const failureIndex = createOpenFailureIndex(db);
const library = createLibraryRepository(db);
const panel = {
  health: createAccountHealthRepository(db),
  societies: createSocietyServices(identity),
  otherSourceKeys: createPriorityResolver(db).availableSources,
  originOf: createPlatformClientFactory(db).originOf,
  artistIdsForWork: library.artistIdsForWork,
};

function listKey(kind) {
  const folders = kind.folders instanceof Map ? JSON.stringify([...kind.folders]) : '';
  return `${kind.q ?? ''}\0${kind.platformBaseUrl ?? ''}\0${folders}`;
}

// @state-holder last panel list snapshot keyed by SQLite PRAGMA data_version, panel-relevant fingerprint, and request args.
let cachedList = null;

const fpStmts = {
  artist: db.prepare("SELECT COUNT(*) AS c, GROUP_CONCAT(id || ':' || COALESCE(source_names,'') || ':' || status) AS g FROM artist"),
  artistName: db.prepare("SELECT COUNT(*) AS c, GROUP_CONCAT(id || ':' || name || ':' || kind || ':' || is_falsified) AS g FROM artist_name"),
  account: db.prepare("SELECT COUNT(*) AS c, GROUP_CONCAT(id || ':' || status || ':' || first_full_done || ':' || COALESCE(display_name,'')) AS g FROM account"),
  selection: db.prepare('SELECT GROUP_CONCAT(artist_id) AS g FROM artist_selection'),
  rescan: db.prepare("SELECT COUNT(*) AS c, GROUP_CONCAT(id || ':' || status) AS g FROM rescan_queue WHERE status != 'done'"),
  doneTasks: db.prepare("SELECT COUNT(*) AS c, COALESCE(MAX(updated_at), 0) AS m FROM crawl_task WHERE status = 'done'"),
  meta: db.prepare(`SELECT
    (SELECT COUNT(*) FROM account_fault) AS c1,
    (SELECT COALESCE(MAX(id), 0) FROM fault_event) AS c2,
    (SELECT GROUP_CONCAT(account_id || ':' || kind || ':' || state || ':' || version || ':' || plan) FROM account_check) AS c3,
    (SELECT COUNT(*) FROM identity_event) AS c4,
    (SELECT COUNT(*) FROM society) AS c5,
    (SELECT COUNT(*) FROM artist_new_site_ack) AS c6,
    (SELECT COALESCE(MAX(ack_released_at), 0) FROM artist_new_site_ack) AS m6`),
  newSiteReleased: db.prepare("SELECT COUNT(*) AS c, COALESCE(MAX(released_at), 0) AS m FROM crawl_work WHERE initial_site = 1 AND release_state IN ('released', 'partial_released') AND released_at IS NOT NULL"),
  newSitePending: db.prepare("SELECT COUNT(*) AS c FROM crawl_work WHERE initial_site = 1 AND release_state IN ('candidate', 'gate_pending')"),
};

function panelFingerprint() {
  const a = fpStmts.artist.get();
  const n = fpStmts.artistName.get();
  const acc = fpStmts.account.get();
  const sel = fpStmts.selection.get();
  const rq = fpStmts.rescan.get();
  const dt = fpStmts.doneTasks.get();
  const meta = fpStmts.meta.get();
  const ns1 = fpStmts.newSiteReleased.get();
  const ns2 = fpStmts.newSitePending.get();
  return [
    failureIndex.fingerprint(),
    a.c, a.g, n.c, n.g, acc.c, acc.g, sel.g, rq.c, rq.g, dt.c, dt.m,
    meta.c1, meta.c2, meta.c3, meta.c4, meta.c5, meta.c6, meta.m6,
    ns1.c, ns1.m, ns2.c,
  ].join('\0');
}

function read(kind) {
  if (kind === 'failures') {
    const cards = failureIndex.failureCards();
    return () => cards;
  }
  const version = failureIndex.dataVersion();
  const loadFolders = !kind.q && kind.libraryRoot != null;
  const key = JSON.stringify([kind.libraryRoot, listKey(kind)]);
  if (cachedList && cachedList.version === version && cachedList.key === key) return () => cachedList.result;
  const folders = loadFolders ? createReveal({
    libraryRoot: () => library.getConfig()?.libraryRoot ?? kind.libraryRoot,
  }).folderPaths(library.listFolders()) : kind.folders;
  const canReuseByFp = !kind.q;
  const fp = canReuseByFp ? panelFingerprint() + (loadFolders ? JSON.stringify([...folders]) : '') : null;
  if (canReuseByFp && cachedList && cachedList.key === key && cachedList.fp === fp) {
    cachedList.version = version;
    return () => cachedList.result;
  }
  const project = captureArtistPanel(identity, {
    ...panel,
    ...kind,
    folders,
    crawlOf: createArtistCrawlRead(db, failureIndex),
    newSiteOf: createArtistNewSiteRead(db),
  });
  return () => {
    const result = project();
    if (loadFolders) result.folders = folders;
    cachedList = { version, fp, key, result };
    return result;
  };
}

serveReads(() => ({ db, read }), project => project());
