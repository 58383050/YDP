// 736/702/GM-162（二审 r6 §1「K4 旧版预览」）：预览的本地命中必须与下载态共用「当前版
// 可用文件」这一裁决。盘上只有旧版时，预览不得读旧版 JPEG，须走远端；下载态为未下载。
import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';

const md5 = (bytes) => crypto.createHash('md5').update(bytes).digest('hex');
const OLD = Buffer.from('old-only-bytes');
const NEW = Buffer.from('new-version-bytes');
const OLD_KEY = md5(OLD);
const NEW_KEY = md5(NEW);

async function until(done) {
  for (let i = 0; i < 800 && !done(); i += 1) await tick();
  assert.equal(done(), true, '受限轮次内收口');
}

test('736 盘上只有旧版：卡片保留旧路径展示，预览与下载态都不认旧版', async (t) => {
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '910',
      url: 'https://files.yande.re/image/910.jpg',
      contentKey: OLD_KEY,
    }),
    transfer: async () => ({ bytes: OLD }),
  });
  const clock = () => 1700000000000;
  f.db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run();
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({ batchId: 'b1', kind: 'incremental', startedAt: clock() });
  const workId = f.db.prepare('INSERT INTO work (created_at) VALUES (?)').run(clock()).lastInsertRowid;
  f.db
    .prepare('INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(workId, 'Y', '910', 'available', null, 400);
  f.db
    .prepare('INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(workId, 'Y', '910', '2000x1000', OLD_KEY, null, null, clock());
  const cw = crawlRepo.recordWork({ roundId: round.id, source: 'Y', workId, artistId: 1, releaseState: 'candidate', now: clock() });
  crawlRepo.setWorkReleaseState(cw.id, 'released');
  const first = await f.service.requestCard({ workId, pageKey: null });
  f.service.start();
  await until(() => f.repo.getTask(first.task.id).status === 'completed');
  f.controls.stop();
  f.db
    .prepare('INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(workId, 'Y', '910', '2000x1000', NEW_KEY, null, null, clock() + 1);

  const domain = createWaterfallDomain({
    db: f.db,
    identityRepo: f.identityRepo,
    crawlRepo,
    libraryRepo: f.library.repo,
    adapterRegistry: createAdapterRegistry(f.db),
    clock,
  });
  const card = domain.repository.cardsOf(1).find((entry) => entry.workId === workId);
  assert.equal(card.downloadState, 'not_downloaded');
  assert.equal(card.present, null, '旧版在盘不算当前版可用');
  assert.equal(domain.repository.previewFacts(workId, null).relPath, null, '预览事实不得指向旧版');

  let readLocal = 0;
  const { fetchPreview } = createHdFetcher({
    factsOf: domain.repository.previewFacts,
    priority: { pick: (_dimension, usable) => ['P', 'Y', 'D'].find(usable) ?? null },
    readBytes: () => {
      readLocal += 1;
      return OLD;
    },
    clients: () => ({ fetchPosts: async () => ({ ok: false, outcome: 'http_403' }) }),
  });
  const reply = await fetchPreview({ workId });
  assert.deepEqual(reply, { ok: false, reason: 'fetch_failed', outcome: 'http_403' });
  assert.equal(readLocal, 0, '一次本地读盘都没有：旧版字节不得冒充当前版');
});
