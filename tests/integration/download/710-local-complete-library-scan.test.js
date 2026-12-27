// 710/GM-024：目标路径上是别的版本时，仍按画师图库的实际字节摘要核验同内容，跳过重复下载并保留已下载状态。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture, makeFolder } from './_fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';

const md5 = (bytes) => crypto.createHash('md5').update(bytes).digest('hex');
const TARGET_REL = '画师甲/144510338 p0 画师甲.jpg';
const OTHER_REL = '画师甲/D_910 画师甲.jpg';

function seed(f, relPath, bytes, contentKey) {
  const abs = path.join(f.libraryRoot, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
  f.library.repo.upsertFile({ artistId: 1, relPath, present: 1, owned: 1, contentKey });
  return abs;
}

test('710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留', async (t) => {
  const oldBytes = Buffer.from('previous-version-bytes');
  const wantedBytes = Buffer.from('current-version-bytes');
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '144510338',
      url: 'https://i.pximg.net/img-original/144510338_p0.jpg',
      contentKey: md5(wantedBytes),
    }),
  });
  const targetAbs = seed(f, TARGET_REL, oldBytes, md5(oldBytes));
  const otherAbs = seed(f, OTHER_REL, wantedBytes, null);
  const targetBefore = f.library.repo.getFile(1, TARGET_REL);
  const otherBefore = f.library.repo.getFile(1, OTHER_REL);

  const result = await f.service.requestCard({ workId: 144510338, pageKey: null });
  assert.equal(result.created, false, '本地已有完整同图不得重复入队');
  assert.equal(result.reason, 'local_complete');
  assert.equal(f.repo.listTasks().length, 0, '不重复下载');
  assert.deepEqual(f.library.repo.getFile(1, TARGET_REL), targetBefore, '目标路径记录原样保留');
  assert.deepEqual(f.library.repo.getFile(1, OTHER_REL), otherBefore, '同内容记录原样保留');
  assert.deepEqual(fs.readFileSync(targetAbs), oldBytes, '异键文件不被替换');
  assert.deepEqual(fs.readFileSync(otherAbs), wantedBytes, '同内容文件不被改写');
});

const SCAN_REL = '画师甲/910 p0 画师甲.jpg';
const SCAN_BYTES = Buffer.from('scan-imported-original-v1');

test('710 gallery defaults survive scan and opaque downloaded names use the registered version', async context => {
  const fixture = downloadIntegrationFixture(context);
  const { library, db } = fixture;
  makeFolder(fixture.libraryRoot, '画师甲', { '910_p0.jpg': SCAN_BYTES, '123_1.jpg': SCAN_BYTES, 'unknown.jpg': SCAN_BYTES });
  const { workId } = createAdmission(db).admitSourceRecord({source:'TWITTER', sourcePid:'123!1', resolution:'1800x800'}, {now:1});
  const version = db.prepare('SELECT id FROM work_version WHERE work_id=?').get(workId);
  library.repo.upsertFolder({ artistId:1, relPath:'画师甲' });
  library.repo.upsertFile({artistId:1,relPath:'画师甲/123_1.jpg',owned:1,contentKey:md5(SCAN_BYTES),versionId:version.id});
  const scan = await library.scanner.scan();
  assert.deepEqual(scan.updated, ['画师甲/123_1.jpg','画师甲/910_p0.jpg']);
  assert.deepEqual(scan.unattributed, ['画师甲/unknown.jpg']);
  assert.equal(library.repo.getFile(1,'画师甲/123_1.jpg').versionId, version.id);
});

function seedReleased(crawlRepo, roundId, { source, workId }) {
  const row = crawlRepo.recordWork({
    roundId, source, workId, artistId: 1, releaseState: 'candidate', now: 1700000000000,
  });
  crawlRepo.setWorkReleaseState(row.id, 'released');
}

function domainOf(f, crawlRepo) {
  return createWaterfallDomain({
    db: f.db,
    identityRepo: f.identityRepo,
    crawlRepo,
    libraryRepo: f.library.repo,
    adapterRegistry: createAdapterRegistry(f.db),
    clock: () => 1700000000000,
  });
}

test('710/721 扫描入库无内容键 P 版本：字节无法验证归版，不冒充当前版', async (t) => {
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '910',
      url: 'https://i.pximg.net/img-original/img/910_p0.jpg',
      contentKey: null,
    }),
    transfer: async () => ({ bytes: SCAN_BYTES }),
  });
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({ batchId: 'scan-attribution', kind: 'incremental', startedAt: 1700000000000 });
  const { admitSourceRecord } = createAdmission(f.db);
  const admission = admitSourceRecord(
    { source: 'P', sourcePid: '910', pages: [{ resolution: '1800x800' }] },
    { now: 1700000000000 },
  );
  assert.equal(admission.result, 'independent');
  seedReleased(crawlRepo, round.id, { source: 'P', workId: admission.workId });

  makeFolder(f.libraryRoot, '画师甲', { '910 p0 画师甲.jpg': SCAN_BYTES });
  const scan = await f.library.scanner.scan();
  assert.deepEqual(scan.updated, ['画师甲/910 p0 画师甲.jpg']);
  const scannedFile = f.library.repo.getFile(1, SCAN_REL);
  assert.equal(scannedFile.owned, 1);
  assert.equal(scannedFile.contentKey, md5(SCAN_BYTES));
  assert.equal(scannedFile.versionId, null, '无内容键版本行无法验证盘上字节属于哪版');

  const domain = domainOf(f, crawlRepo);
  const card = domain.repository.cardsOf(1).find((entry) => entry.workId === admission.workId);
  assert.equal(card.downloadState, 'not_downloaded', '未验证归属不得冒充当前版');
  assert.equal(domain.repository.previewFacts(admission.workId, 'p0').relPath, null);
  assert.equal(domain.repository.revealTarget(admission.workId, 'p0'), null);

  const request = await f.service.requestCard({ workId: admission.workId, pageKey: 'p0' });
  assert.equal(request.created, true, 'GM-141 只对可验证归属跳过；无证据不得短路');
  assert.equal(f.repo.listTasks().length, 1);
});

test('710/726 扫描入库：有原生摘要的站点按实测字节归版，无键 P 版本不冒充当前版', async (t) => {
  const yBytes = Buffer.from('scan-imported-y-original');
  const pBytes = Buffer.from('scan-imported-p-keyless');
  const yKey = md5(yBytes);
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '910',
      url: 'https://i.pximg.net/img-original/img/910_p0.jpg',
      contentKey: null,
    }),
  });
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({ batchId: 'scan-share', kind: 'incremental', startedAt: 1700000000000 });
  const { admitSourceRecord } = createAdmission(f.db);
  const yAdmission = admitSourceRecord(
    { source: 'Y', sourcePid: '302', resolution: '1800x800', contentKey: yKey },
    { now: 1700000000000 },
  );
  const pAdmission = admitSourceRecord(
    { source: 'P', sourcePid: '910', pages: [{ resolution: '1800x800' }] },
    { now: 1700000000000 },
  );
  seedReleased(crawlRepo, round.id, { source: 'Y', workId: yAdmission.workId });
  seedReleased(crawlRepo, round.id, { source: 'P', workId: pAdmission.workId });

  makeFolder(f.libraryRoot, '画师甲', {
    '302 画师甲.jpg': yBytes,
    '910 p0 画师甲.jpg': pBytes,
  });
  await f.library.scanner.scan();
  const yFile = f.library.repo.getFile(1, '画师甲/302 画师甲.jpg');
  const pFile = f.library.repo.getFile(1, '画师甲/910 p0 画师甲.jpg');
  assert.equal(yFile.versionId, yAdmission.versionIds[0], 'Y 原生摘要与实测字节全等 → 归该版本行');
  assert.equal(pFile.versionId, null, 'P 无原生摘要，扫描字节无从对版');

  const domain = domainOf(f, crawlRepo);
  const pCard = domain.repository.cardsOf(1).find((entry) => entry.workId === pAdmission.workId);
  const yCard = domain.repository.cardsOf(1).find((entry) => entry.workId === yAdmission.workId);
  assert.equal(yCard.downloadState, 'downloaded');
  assert.equal(yCard.relPath, '画师甲/302 画师甲.jpg');
  assert.equal(pCard.downloadState, 'not_downloaded', '无键版本行的扫描字节不被认作当前版');
  assert.equal(domain.repository.previewFacts(pAdmission.workId, 'p0').relPath, null);
});

test('710/738 扫描入库可验证当前版被外部删除：归属保留，deleted 且预览定位不回退', async (t) => {
  const bytes = Buffer.from('scan-imported-y-current');
  const key = md5(bytes);
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '910',
      url: 'https://i.pximg.net/img-original/img/910_p0.jpg',
      contentKey: null,
    }),
  });
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({ batchId: 'scan-deleted', kind: 'incremental', startedAt: 1700000000000 });
  const { admitSourceRecord } = createAdmission(f.db);
  const admission = admitSourceRecord(
    { source: 'Y', sourcePid: '910', resolution: '1800x800', contentKey: key },
    { now: 1700000000000 },
  );
  seedReleased(crawlRepo, round.id, { source: 'Y', workId: admission.workId });

  const relPath = '画师甲/910 画师甲.jpg';
  makeFolder(f.libraryRoot, '画师甲', { '910 画师甲.jpg': bytes });
  await f.library.scanner.scan();
  fs.rmSync(path.join(f.libraryRoot, relPath));
  await f.library.presence.verifyPresence();

  const domain = domainOf(f, crawlRepo);
  const card = domain.repository.cardsOf(1).find((entry) => entry.workId === admission.workId);
  assert.equal(card.downloadState, 'deleted', 'GM-317：外部删除的当前版报 deleted');
  assert.equal(card.present, 0);
  assert.equal(card.owned, 1);
  assert.equal(card.relPath, relPath, '行归属仍指当前版路径');
  assert.equal(domain.repository.previewFacts(admission.workId, null).relPath, null, '预览不读已删文件');
  assert.equal(domain.repository.revealTarget(admission.workId, null), null, '定位不指向已删文件');
});

test('710/726 重扫：字节不变保留已验证归属，字节替换按实测摘要重新对版', async (t) => {
  const v1Bytes = Buffer.from('scan-rescan-version-one');
  const v2Bytes = Buffer.from('scan-rescan-version-two');
  const v1Key = md5(v1Bytes);
  const v2Key = md5(v2Bytes);
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '910',
      url: 'https://i.pximg.net/img-original/img/910_p0.jpg',
      contentKey: null,
    }),
  });
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({ batchId: 'scan-keep', kind: 'incremental', startedAt: 1700000000000 });
  const { admitSourceRecord } = createAdmission(f.db);
  const first = admitSourceRecord(
    { source: 'Y', sourcePid: '910', resolution: '1800x800', contentKey: v1Key },
    { now: 1700000000000 },
  );
  const second = admitSourceRecord(
    { source: 'Y', sourcePid: '910', resolution: '2000x900', contentKey: v2Key },
    { now: 1700000000001 },
  );
  assert.equal(second.result, 'versioned');
  seedReleased(crawlRepo, round.id, { source: 'Y', workId: first.workId });

  const relPath = '画师甲/910 画师甲.jpg';
  makeFolder(f.libraryRoot, '画师甲', { '910 画师甲.jpg': v1Bytes });
  await f.library.scanner.scan();
  const attributed = f.library.repo.getFile(1, relPath);
  assert.equal(attributed.versionId, first.versionIds[0], '旧字节按实测摘要归旧版本行，不冒认当前版');
  const domain = domainOf(f, crawlRepo);
  assert.equal(
    domain.repository.cardsOf(1).find((entry) => entry.workId === first.workId).downloadState,
    'not_downloaded',
    '当前版本行是第二版，旧字节不构成已下载',
  );

  await f.library.scanner.scan();
  const kept = f.library.repo.getFile(1, relPath);
  assert.equal(kept.versionId, first.versionIds[0], '字节不变，已验证归属保持不变');
  assert.equal(kept.contentKey, v1Key, '字节摘要照常刷新');

  fs.writeFileSync(path.join(f.libraryRoot, relPath), v2Bytes);
  await f.library.scanner.scan();
  const replaced = f.library.repo.getFile(1, relPath);
  assert.equal(replaced.versionId, second.versionIds[0], '字节替换后按新摘要重新对版');
  assert.equal(
    domain.repository.cardsOf(1).find((entry) => entry.workId === first.workId).downloadState,
    'downloaded',
  );
});
