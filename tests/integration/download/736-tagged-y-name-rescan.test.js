import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { assertOriginalAdmission } from '../../../src/server/download/size-admission.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';

const sharp = createRequire(resolve('package.json'))('sharp');
const key = (bytes) => createHash('md5').update(bytes).digest('hex');
const jpeg = (background) => sharp({ create: { width: 2000, height: 900, channels: 3, background } }).jpeg().toBuffer();

async function complete(f, decision) {
  assert.equal(decision.created, true);
  for (let i = 0; i < 1200; i += 1) {
    const task = f.repo.getTask(decision.task.id);
    if (task.status === 'completed') return task;
    if (task.status === 'failed') throw new Error('Expected valid downloaded JPEG');
    await tick();
  }
  throw new Error('Download did not complete');
}

test('736 带标签 Y 名（含 -N）按所在画师目录重扫并回到真实字节版本', async (t) => {
  const oldBytes = await jpeg('#345678');
  const newBytes = await jpeg('#908765');
  let current = oldBytes;
  let resolveCard;
  const f = downloadIntegrationFixture(t, {
    resolveCard: (card) => resolveCard(card),
    transfer: async () => ({ bytes: current }),
    verifyOriginal: assertOriginalAdmission,
  });
  const artistId = Number(f.db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid);
  f.library.repo.upsertFolder({ artistId, relPath: 'Audit' });
  const admit = createAdmission(f.db).admitSourceRecord;
  const v1 = admit({ source: 'Y', sourcePid: '910', resolution: '2000x900', contentKey: key(oldBytes) }, { now: 10 });
  const crawl = createCrawlRepository(f.db);
  const round = crawl.createRound({ batchId: '736-tagged-rescan', kind: 'incremental', startedAt: 10 });
  const row = crawl.recordWork({ roundId: round.id, source: 'Y', workId: v1.workId, artistId, releaseState: 'candidate', now: 10 });
  crawl.setWorkReleaseState(row.id, 'released');
  const { repository } = createWaterfallDomain({
    db: f.db, identityRepo: f.identityRepo, crawlRepo: crawl,
    libraryRepo: f.library.repo, adapterRegistry: createAdapterRegistry(f.db), clock: () => 30,
  });
  createMetadata(f.db, { priority: { pick: (rows) => rows[0] } }).applyVisit({
    workId: v1.workId, source: 'Y', tags: [process.env.B06_AUDIT_TAG ?? 'banana_oekaki', 'blue_archive', 'halo'], now: 11,
  });
  resolveCard = createCardResolver({
    cardOf: (workId, pageKey) =>
      repository.cardsOf(artistId).find((card) => card.workId === workId && card.pageKey === pageKey),
    priority: { pick: (rows) => rows[0] },
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{
      fileUrl: 'https://files.yande.re/image/original/910.jpg',
      fileSize: current.length, width: 2000, height: 900, contentKey: key(current),
    }] }) }),
    artistNameOf: () => 'Audit',
  });
  f.service.start();
  const first = await complete(f, await f.service.requestCard({ workId: v1.workId, pageKey: null }));
  const v2 = admit({ source: 'Y', sourcePid: '910', resolution: '2000x900', contentKey: key(newBytes) }, { now: 20 });
  assert.equal(v2.result, 'versioned');
  current = newBytes;
  const second = await complete(f, await f.service.requestCard({ workId: v1.workId, pageKey: null }));
  const rel = second.target_rel_path;
  assert.notEqual(rel, first.target_rel_path);
  writeFileSync(resolve(f.libraryRoot, rel), oldBytes);
  const scan = await f.library.scanner.scan();
  await f.library.presence.verifyPresence();
  const registered = f.library.repo.getFile(artistId, rel);
  const card = repository.cardsOf(artistId)[0];
  f.controls.stop();
  assert.equal(scan.unattributed.length, 0, '正式带标签 Y 名不得落入未归属清单');
  assert.equal(registered.contentKey, key(oldBytes));
  assert.equal(card.downloadState, 'not_downloaded');
  assert.equal(repository.previewFacts(v1.workId).relPath, null);
  assert.equal(repository.revealTarget(v1.workId), null);
  assert.equal((await f.service.requestCard({ workId: v1.workId, pageKey: null })).created, true);
});
