import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createAttributionFacts } from '../../../src/server/attribution/ownership.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { cooperationReader } from '../../../src/server/identity/coop-credits.js';
import { createReleasedFacts } from '../../../src/server/waterfall/released-facts.js';
import { createPageIdentity } from '../../../src/server/waterfall/page-identity.js';
import { createWaterfallRepository } from '../../../src/server/waterfall/repository.js';
import { createPostedAt } from '../../../src/server/waterfall/posted-at.js';
import { createRecovery } from '../../../src/server/waterfall/recovery.js';
import { createPageDates } from '../../../src/server/waterfall/page-dates.js';

function setupFixture() {
  const db = openDatabase(':memory:');
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const crawlRepo = createCrawlRepository(db);
  const attributionRepo = createAttributionRepository(db);
  const priority = createPriorityResolver(db);
  const admission = createAdmission(db);
  const metadata = createMetadata(db, { priority });
  const gates = createGates({ repository: crawlRepo, clock: () => 1000 });
  const attributionFacts = createAttributionFacts({ attributionRepo, identityRepo });

  const artistA = identityRepo.createArtist({ name: 'alice' });
  const artistB = identityRepo.createArtist({ name: 'bob' });
  const groupC = identityRepo.createArtist({ name: 'studio_c' });

  identityRepo.addAccount({
    artistId: artistA,
    platform: 'Y',
    accountUid: '101',
    displayName: 'alice',
    evidence: [{ kind: 'catalog_tag', tag: 'alice' }],
  });
  identityRepo.addAccount({
    artistId: groupC,
    platform: 'Y',
    accountUid: '103',
    displayName: 'studio_c',
    evidence: [{ kind: 'catalog_tag', tag: 'studio_c' }],
  });

  const round = crawlRepo.createRound({ batchId: 'b1', kind: 'incremental', startedAt: 100 });

  // 1) artistA 自己抓到的作品
  const wOwn = admission.admitSourceRecord({ source: 'P', sourcePid: '1001', resolution: '1000x1000', postedAt: 1000 }, { now: 100 }).workId;
  const cwOwn = crawlRepo.recordWork({ roundId: round.id, artistId: artistA, workId: wOwn, source: 'P', releaseState: 'candidate', now: 101 });
  crawlRepo.setWorkReleaseState(cwOwn.id, 'released');

  // 2) artistB 抓到但经 work_attribution 明确归属给 artistA 的作品
  const wAttr = admission.admitSourceRecord({ source: 'P', sourcePid: '1002', resolution: '1000x1000', postedAt: 1001 }, { now: 100 }).workId;
  const cwAttr = crawlRepo.recordWork({ roundId: round.id, artistId: artistB, workId: wAttr, source: 'P', releaseState: 'candidate', now: 102 });
  crawlRepo.setWorkReleaseState(cwAttr.id, 'released');
  attributionRepo.upsertAttribution(1002, { mainArtistId: artistA });

  // 3) groupC 抓到、靠 work_meta 社团+画师标签归属给 artistA 的合作作品
  const wCoop = admission.admitSourceRecord({ source: 'Y', sourcePid: '2003', resolution: '1000x1000', postedAt: 1002 }, { now: 100 }).workId;
  metadata.applyVisit({
    workId: wCoop,
    source: 'Y',
    tags: ['studio_c', 'alice'],
    tagTypes: { studio_c: 'circle', alice: 'artist' },
  });
  const cwCoop = crawlRepo.recordWork({ roundId: round.id, artistId: groupC, workId: wCoop, source: 'Y', releaseState: 'candidate', now: 103 });
  crawlRepo.setWorkReleaseState(cwCoop.id, 'released');

  // 4) 无关画师 artistB 的普通作品
  const wOther = admission.admitSourceRecord({ source: 'P', sourcePid: '1004', resolution: '1000x1000', postedAt: 1003 }, { now: 100 }).workId;
  const cwOther = crawlRepo.recordWork({ roundId: round.id, artistId: artistB, workId: wOther, source: 'P', releaseState: 'candidate', now: 104 });
  crawlRepo.setWorkReleaseState(cwOther.id, 'released');

  const rawReleased = createReleasedFacts({ db, gates, pLinkStateOf: (pid) => attributionFacts.pLinkStateOf(pid) });
  const listReleasedCalls = [];
  const released = {
    ...rawReleased,
    listReleased(artistId) {
      listReleasedCalls.push(artistId);
      return rawReleased.listReleased(artistId);
    },
  };

  const pageIdentity = createPageIdentity({ db });
  const libraryRepo = { listFiles: () => [] };
  const repo = createWaterfallRepository({
    db,
    released,
    libraryRepo,
    priority,
    pageIdentity,
    artistOfAdmittedWork: crawlRepo.artistOfWork,
    attributionOfCard: (sources) => attributionFacts.factsOfCard({ sources }),
    cooperation: cooperationReader(db, identityRepo),
    societyWorksOfArtist: (id) => attributionFacts.societyWorksOfArtist(id),
    societyPidsOf: (id) => attributionFacts.societyPidsOf(id),
    siteWorksOf: () => () => false,
  });
  const postedAt = createPostedAt({ released, priority });
  const recovery = createRecovery({ released, crawlRepo });
  const pageDates = createPageDates({ released, pageIdentity });

  return {
    db,
    artistA,
    artistB,
    groupC,
    wOwn,
    wAttr,
    wCoop,
    wOther,
    repo,
    postedAt,
    recovery,
    pageDates,
    listReleasedCalls,
  };
}

test('cardsOf(artistId) 按画师范围查询，不触发无参全库 listReleased()，且保留自有/归属/合作作品', () => {
  const f = setupFixture();
  const cardsA = f.repo.cardsOf(f.artistA);
  const workIdsA = cardsA.map((c) => c.workId).sort((a, b) => a - b);
  assert.deepEqual(workIdsA, [f.wOwn, f.wAttr, f.wCoop].sort((a, b) => a - b));
  assert.equal(
    f.listReleasedCalls.includes(undefined),
    false,
    `cardsOf(artistA) 不应触发无参全库 listReleased()，实际调用参数: ${JSON.stringify(f.listReleasedCalls)}`,
  );

  // groupC 的关联视图仍可见合作作品（association = true）
  f.listReleasedCalls.length = 0;
  const assocC = f.repo.cardsOf(f.groupC, { association: true });
  assert.deepEqual(assocC.map((c) => [c.workId, c.association]), [[f.wCoop, true]]);
  assert.equal(f.listReleasedCalls.includes(undefined), false);
});

test('单作品查询（previewFacts/revealTarget/cardsOf({workId})/postedAtOf/recoveryOf）与 pageDates 不触发无参全库 listReleased()', () => {
  const f = setupFixture();
  assert.ok(f.repo.previewFacts(f.wOwn));
  assert.equal(f.repo.revealTarget(f.wOwn), null);
  assert.equal(f.repo.cardsOf({ workId: f.wOwn }).length, 1);
  assert.equal(f.postedAt.postedAtOf(f.wOwn), 1000);
  assert.equal(f.recovery.recoveryOf(f.wOwn), false);
  assert.equal(f.pageDates.pagesOf({ artistId: f.artistA, source: 'P' }).length, 1);
  assert.equal(
    f.listReleasedCalls.includes(undefined),
    false,
    `单作品与按画师日期查询不应触发无参全库 listReleased()，实际调用参数: ${JSON.stringify(f.listReleasedCalls)}`,
  );
});
