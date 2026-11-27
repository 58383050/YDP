// 736/GM-299／GM-317（一审 r13 §2.1 736／§2.5 I4）：无内容键形态下
// 「这张卡当前的本地文件是哪一份」仍由同一选择点回答：在盘行优先，
// 卡片、预览与定位同指该行；重新下载成功后立即回到已下载。
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createPresence } from '../../../src/server/library/presence.js';

const OLD = '画师甲/910 p0 画师甲.jpg';
const LIVE = '画师甲/910 p0 画师甲-1.jpg';

async function until(done) {
  for (let i = 0; i < 800 && !done(); i += 1) await tick();
  return done();
}

test('736 无内容键两行并存：卡片、预览与定位同取在盘行', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '910', postedAt: 300, pages: 1 });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  const versionId = env.db.prepare('SELECT id FROM work_version WHERE work_id = ? ORDER BY id LIMIT 1').get(workId).id;
  env.libraryRepo.upsertFile({ artistId, relPath: OLD, present: 0, owned: 1, versionId });
  env.libraryRepo.upsertFile({ artistId, relPath: LIVE, present: 1, owned: 1, versionId });

  const card = env.repository.cardsOf(artistId).find((entry) => entry.workId === workId);
  assert.equal(card.downloadState, 'downloaded', '在盘行即已下载');
  assert.equal(card.present, 1);
  assert.equal(card.relPath, LIVE, '卡片路径不得停在已删行');
  assert.equal(env.repository.previewFacts(workId, 'p0').relPath, LIVE, '预览命中在盘原图');
  assert.deepEqual(env.repository.revealTarget(workId, 'p0'), { workId, relPath: LIVE }, '定位与预览同源');
});

test('736 无内容键：外部删除后重新下载成功，立即回到已下载并指向新文件', async (t) => {
  let url = 'https://i.pximg.net/img-original/img/910_p0.jpg';
  let bytes = Buffer.from('p-v1-jpg');
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({ artistId: 1, artistName: '画师甲', sourcePid: '910', url, contentKey: null }),
    transfer: async () => ({ bytes }),
  });
  const clock = () => 1700000000000;
  f.db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run();
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({ batchId: 'keyless-redownload', kind: 'incremental', startedAt: clock() });
  const workId = f.db.prepare('INSERT INTO work (created_at) VALUES (?)').run(clock()).lastInsertRowid;
  f.db
    .prepare('INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, ?, ?, ?, ?)')
    .run(workId, 'P', '910', 'available', clock());
  f.db
    .prepare(
      'INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(workId, 'P', '910', '1200x800', null, 'p0', 'pages_response', clock());
  const row = crawlRepo.recordWork({ roundId: round.id, source: 'P', workId, artistId: 1, releaseState: 'candidate', now: clock() });
  crawlRepo.setWorkReleaseState(row.id, 'released');

  f.service.start();
  const first = await f.service.requestCard({ workId, pageKey: 'p0' });
  await until(() => first.task && f.repo.getTask(first.task.id).status === 'completed');
  const firstPath = f.repo.getTask(first.task.id).target_rel_path;
  rmSync(join(f.libraryRoot, firstPath));
  const presence = createPresence({ repo: f.library.repo, pathConfig: f.library.pathConfig });
  await presence.verifyPresence();

  url = 'https://i.pximg.net/img-original/img/910_p0.png';
  bytes = Buffer.from('p-v2-png');
  const second = await f.service.requestCard({ workId, pageKey: 'p0' });
  await until(() => second.task && f.repo.getTask(second.task.id).status === 'completed');
  f.controls.stop();

  const live = f.repo.getTask(second.task.id).target_rel_path;
  const files = f.library.repo.listFiles(1).map((file) => `${file.rel_path}|present=${file.present}`);
  assert.deepEqual(files.sort(), [`${firstPath}|present=0`, `${live}|present=1`].sort());
  assert.ok(existsSync(join(f.libraryRoot, live)), '重下文件真实在盘');

  const domain = createWaterfallDomain({
    db: f.db,
    identityRepo: f.identityRepo,
    crawlRepo,
    libraryRepo: f.library.repo,
    adapterRegistry: createAdapterRegistry(f.db),
    clock,
  });
  const card = domain.repository.cardsOf(1).find((entry) => entry.workId === workId);
  assert.equal(card.downloadState, 'downloaded', '重新下载成功立即更新为已下载');
  assert.equal(card.present, 1);
  assert.equal(card.relPath, live);
  assert.equal(domain.repository.previewFacts(workId, 'p0').relPath, live);
  assert.deepEqual(domain.repository.revealTarget(workId, 'p0'), { workId, relPath: live });
});

