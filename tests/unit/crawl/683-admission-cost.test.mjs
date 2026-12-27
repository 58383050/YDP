import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from './_crawl-fixture.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createSimilarityAdmission } from '../../../src/server/similarity/admission.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

test('683 concurrent page snapshots leave an event-loop turn between reads', async () => {
  const events = [];
  const admission = createSimilarityAdmission({ artistOf: id => id, admittedPagesOf(artistId) {
    events.push(artistId);
    if (artistId === 1) setImmediate(() => events.push('http'));
    return [];
  } });
  await Promise.all([1, 2, 3].map(workId => admission.similarity({ workId })));
  assert.deepEqual(events, [1, 'http', 2, 3]);
});

test('683 admission reads only this artist and uses indexed work identities', context => {
  const { db, repository: crawlRepo } = setupCrawl(context);
  const { repository } = createWaterfallDomain({ db, crawlRepo });
  const reads = context.mock.method(crawlRepo, 'listWorksByState');
  const prepare = db.prepare.bind(db);
  const scans = [];
  context.mock.method(db, 'prepare', sql => {
    for (const row of prepare(`EXPLAIN QUERY PLAN ${sql}`).all()) {
      if (/SCAN (work_version|crawl_work|wv)\b/.test(row.detail)) scans.push(row.detail);
    }
    return prepare(sql);
  });
  repository.admittedPagesOf(293, 1);
  crawlRepo.artistOfWork(1);
  const versions = createVersions(db);
  versions.versionRows(1);
  versions.listBySource('P', '1');
  assert.deepEqual(scans, []);
  assert.equal(reads.mock.calls[0].arguments[2], 293);
});

test('683 a long run of completed pairs yields to pending HTTP callbacks', async () => {
  const pages = Array.from({ length: 1500 }, (_, index) => ({ workId: index + 1 }));
  let count = 0;
  const admission = createSimilarityAdmission({ artistOf: () => 1, admittedPagesOf: () => pages,
    executor: { async ensureBatch(pairs) { count += pairs.length; } } });
  const during = new Promise(resolve => setImmediate(() => resolve(count)));
  assert.deepEqual(await admission.similarity({ workId: 1 }), { ok: true });
  assert.equal(count, 1499);
  assert.ok(await during < count);
});
