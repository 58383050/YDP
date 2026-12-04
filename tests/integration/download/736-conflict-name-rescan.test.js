// 726 后段 / 736（GM-207 / GM-299）：正式下载合法产出的冲突名（-N）必须与普通名共用同一解析契约。
// 重扫按实得字节重新归版并更新 local_file；卡片/预览/定位与下载入口对同一版本给出一致事实。
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

const root = process.cwd();
const load = (name) => import(pathToFileURL(resolve(root, name)));
const sharp = createRequire(resolve(root, 'package.json'))('sharp');
const { downloadIntegrationFixture, tick } = await load('tests/integration/download/_fixture.js');
const { createAdmission } = await load('src/server/platform/works/admission.js');
const { createCrawlRepository } = await load('src/server/crawl/repository.js');
const { createWaterfallDomain } = await load('src/server/waterfall/domain.js');
const { createAdapterRegistry } = await load('src/server/platform/adapters/registry.js');
const { assertOriginalAdmission } = await load('src/server/download/size-admission.js');
const key = (bytes) => createHash('md5').update(bytes).digest('hex');
const jpeg = (background) =>
  sharp({ create: { width: 2000, height: 900, channels: 3, background } }).jpeg().toBuffer();

async function complete(f, decision) {
  assert.equal(decision.created, true);
  for (let i = 0; i < 1200; i += 1) {
    const task = f.repo.getTask(decision.task.id);
    if (task.status === 'completed') return task;
    if (task.status === 'failed') throw Error('expected valid downloaded JPEG');
    await tick();
  }
  throw Error('download did not complete');
}

test('736 冲突名重扫按实得字节归版：卡片/预览/定位与下载入口一致', async (t) => {
  const oldBytes = await jpeg('#345678');
  const newBytes = await jpeg('#908765');
  let current = oldBytes;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1, artistName: 'Audit', sourcePid: '910',
      url: 'https://files.yande.re/image/original/910.jpg',
      contentKey: key(current),
    }),
    transfer: async () => ({ bytes: current }),
    verifyOriginal: assertOriginalAdmission,
  });
  const artistId = Number(
    f.db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid,
  );
  f.library.repo.upsertFolder({ artistId, relPath: 'Audit' });
  const admit = createAdmission(f.db).admitSourceRecord;
  const v1 = admit(
    { source: 'Y', sourcePid: '910', resolution: '2000x900', contentKey: key(oldBytes) },
    { now: 10 },
  );
  const crawl = createCrawlRepository(f.db);
  const round = crawl.createRound({ batchId: 'r11-collision', kind: 'incremental', startedAt: 10 });
  const row = crawl.recordWork({
    roundId: round.id, source: 'Y', workId: v1.workId, artistId, releaseState: 'candidate', now: 10,
  });
  crawl.setWorkReleaseState(row.id, 'released');
  const { repository } = createWaterfallDomain({
    db: f.db,
    identityRepo: f.identityRepo,
    crawlRepo: crawl,
    libraryRepo: f.library.repo,
    adapterRegistry: createAdapterRegistry(f.db),
    clock: () => 30,
  });
  const request = () => f.service.requestCard({ workId: v1.workId, pageKey: null });
  f.service.start();
  const first = await complete(f, await request());
  const v2 = admit(
    { source: 'Y', sourcePid: '910', resolution: '2000x900', contentKey: key(newBytes) },
    { now: 20 },
  );
  assert.equal(v2.result, 'versioned');
  current = newBytes;
  const second = await complete(f, await request());
  const rel = second.target_rel_path;
  assert.notEqual(rel, first.target_rel_path);
  assert.equal(key(readFileSync(resolve(f.libraryRoot, rel))), key(newBytes));
  assert.equal(repository.previewFacts(v1.workId).relPath, rel);

  // 盘上冲突名被换回旧字节：重扫必须识别 -1 后缀，并按实得字节重新归版。
  writeFileSync(resolve(f.libraryRoot, rel), oldBytes);
  const scan = await f.library.scanner.scan();
  await f.library.presence.verifyPresence();
  assert.deepEqual(scan.unattributed, [], '冲突名不得落入无法归属清单');
  assert.ok(scan.updated.includes(rel), '冲突名必须参与重扫归版');

  const registered = f.library.repo.getFile(artistId, rel);
  const card = repository.cardsOf(artistId)[0];
  const preview = repository.previewFacts(v1.workId).relPath;
  const reveal = repository.revealTarget(v1.workId)?.relPath ?? null;
  f.controls.stop();
  const redownload = await request();
  assert.deepEqual(
    [registered.contentKey, card.downloadState, preview, reveal, redownload.created],
    [key(oldBytes), 'not_downloaded', null, null, true],
  );
});
