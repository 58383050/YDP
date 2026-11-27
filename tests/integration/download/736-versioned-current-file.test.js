// 736/738/696/726：同作品同页两版并存时，卡片「当前本地文件」只有一个选择点。
// 红态（一审 r10 §2.5）：relPath 停在先落盘版、下载态取当前版、重下找不到当前版、deleted 不可达。
import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createRedownload } from '../../../src/server/download/redownload.js';

const md5 = (bytes) => crypto.createHash('md5').update(bytes).digest('hex');
const OLD = Buffer.from('old-version-bytes');
const NEW = Buffer.from('new-version-bytes');
const OLD_KEY = md5(OLD);
const NEW_KEY = md5(NEW);

async function until(done) {
  for (let i = 0; i < 800 && !done(); i += 1) await tick();
  assert.equal(done(), true, '两版任务都应在受限轮次内收口');
}

// 真实下载服务产出两版文件（真实落盘），再按 admission 的 versioned 语义追加第二行 work_version
//（versions.js 只 INSERT，同页多版本行并存＝602）。读面取真实 domain 装配。
async function twoVersions(t) {
  let contentKey = OLD_KEY;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '910',
      url: 'https://files.yande.re/image/910.jpg',
      contentKey,
    }),
    transfer: async (task) => ({ bytes: task.content_key === OLD_KEY ? OLD : NEW }),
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
  contentKey = NEW_KEY;
  const second = await f.service.requestCard({ workId, pageKey: null });
  f.service.start();
  await until(
    () => f.repo.getTask(first.task.id).status === 'completed' && f.repo.getTask(second.task.id).status === 'completed',
  );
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
  const cardOf = () => domain.repository.cardsOf(1).find((card) => card.workId === workId);
  return { f, domain, workId, cardOf, oldRel: first.task.target_rel_path, newRel: second.task.target_rel_path };
}

test('736 同页两版并存：卡片路径、下载态、定位同指当前版', async (t) => {
  const { f, domain, workId, cardOf, oldRel, newRel } = await twoVersions(t);
  assert.notEqual(oldRel, newRel, '两版各占一个文件');
  assert.deepEqual(
    f.library.repo.listFiles(1).map((file) => [file.rel_path, file.contentKey]),
    [[oldRel, OLD_KEY], [newRel, NEW_KEY]],
  );

  const card = cardOf();
  assert.equal(card.relPath, newRel, '卡片路径＝当前版那一行，不是先落盘版');
  assert.equal(card.present, 1);
  assert.equal(card.owned, 1);
  assert.equal(card.downloadState, 'downloaded');
  assert.equal(domain.repository.previewFacts(workId, null).relPath, newRel, '696 预览事实同指当前版');
  assert.deepEqual(domain.repository.revealTarget(workId, null), { workId, relPath: newRel }, '696 定位同指当前版');
});

test('738 外部删除当前版：卡片出「已删除」，重下入口仍能定位当前版', async (t) => {
  const { f, domain, cardOf, newRel } = await twoVersions(t);
  const current = f.library.repo.listFiles(1).find((file) => file.rel_path === newRel);
  f.library.repo.setFilePresent(current.id, 0);

  const card = cardOf();
  assert.equal(card.relPath, newRel, '当前版被删仍识别得出这是当前版那一行');
  assert.equal(card.present, 0);
  assert.equal(card.owned, 1, '记录与下载历史保留');
  assert.equal(card.downloadState, 'deleted', '736 三态之一：deleted 可达');

  const seen = [];
  const redownload = createRedownload({
    cardsOf: domain.repository.cardsOf,
    requestCard: async (args) => {
      seen.push(args);
      return { task: { id: 1, status: 'pending' }, created: true };
    },
  });
  assert.notEqual(await redownload({ artistId: 1, relPath: newRel }), null, '按当前版路径重下能命中卡片');
  assert.equal(seen.length, 1);
  assert.equal(seen[0].workId, card.workId);
  assert.equal(seen[0].pageKey, card.pageKey);
});

test('736 旧版仍在盘时不得冒充当前版：删除当前版后状态不是 downloaded', async (t) => {
  const { f, cardOf, oldRel, newRel } = await twoVersions(t);
  const current = f.library.repo.listFiles(1).find((file) => file.rel_path === newRel);
  f.library.repo.setFilePresent(current.id, 0);
  const old = f.library.repo.listFiles(1).find((file) => file.rel_path === oldRel);
  assert.equal(old.present, 1, '旧版文件确实仍在盘');

  const card = cardOf();
  assert.notEqual(card.downloadState, 'downloaded', '旧版在盘不得把当前版标成已下载');
  assert.equal(card.downloadState, 'deleted');
  assert.equal(card.relPath, newRel);
});
