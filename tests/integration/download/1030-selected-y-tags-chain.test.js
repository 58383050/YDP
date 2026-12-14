import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { downloadIntegrationFixture } from './_fixture.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { assertOriginalAdmission } from '../../../src/server/download/size-admission.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';

const sharp = createRequire(resolve('package.json'))('sharp');
const key = (bytes) => createHash('md5').update(bytes).digest('hex');

async function complete(f, decision) {
  assert.equal(decision.created, true);
  const deadline = performance.now() + 10_000;
  while (performance.now() < deadline) {
    const task = f.repo.getTask(decision.task.id);
    if (task.status === 'completed') return task;
    if (task.status === 'failed') throw new Error('Expected valid downloaded JPEG');
    await delay(10);
  }
  throw new Error('Download did not complete');
}

test('1030 正式 Y 名取所选站方响应标签而非卡片旧展示元数据', async (t) => {
  const bytes = await sharp({ create: { width: 2000, height: 900, channels: 3, background: '#908765' } })
    .jpeg().toBuffer();
  let resolveCard;
  const f = downloadIntegrationFixture(t, {
    resolveCard: (card) => resolveCard(card),
    transfer: async () => ({ bytes }),
    verifyOriginal: assertOriginalAdmission,
  });
  const artistId = Number(f.db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid);
  f.library.repo.upsertFolder({ artistId, relPath: 'Audit' });
  const admit = createAdmission(f.db).admitSourceRecord;
  const admitted = admit({ source: 'Y', sourcePid: '910', resolution: '2000x900', contentKey: key(bytes) }, { now: 10 });
  const crawl = createCrawlRepository(f.db);
  const round = crawl.createRound({ batchId: '1030-selected-tags', kind: 'incremental', startedAt: 10 });
  const row = crawl.recordWork({ roundId: round.id, source: 'Y', workId: admitted.workId, artistId, releaseState: 'candidate', now: 10 });
  crawl.setWorkReleaseState(row.id, 'released');
  const { repository } = createWaterfallDomain({
    db: f.db, identityRepo: f.identityRepo, crawlRepo: crawl,
    libraryRepo: f.library.repo, adapterRegistry: createAdapterRegistry(f.db), clock: () => 30,
  });
  createMetadata(f.db, { priority: { pick: (rows) => rows[0] } }).applyVisit({
    workId: admitted.workId, source: 'Y', tags: ['cached_old_tag'], now: 11,
  });
  resolveCard = createCardResolver({
    cardOf: (workId, pageKey) =>
      repository.cardsOf(artistId).find((card) => card.workId === workId && card.pageKey === pageKey),
    priority: { pick: (rows) => rows[0] },
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{
      fileUrl: 'https://files.yande.re/image/original/910.jpg',
      fileSize: bytes.length, width: 2000, height: 900, contentKey: key(bytes),
      tags: ['banana_oekaki', 'blue_archive', 'halo'],
    }] }) }),
    artistNameOf: () => 'Y_Authority',
  });
  f.service.start();
  const task = await complete(f, await f.service.requestCard({ workId: admitted.workId, pageKey: null }));
  assert.equal(task.target_rel_path, 'Audit/yande.re 910 Y_Authority banana_oekaki blue_archive halo.jpg');
});
