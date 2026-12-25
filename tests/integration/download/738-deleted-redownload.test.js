// 738：软件外删除后保留记录与历史并显示已删除；主动重下成功后恢复已下载；不重排、不自动补回。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { createPresence } from '../../../src/server/library/presence.js';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';
import { downloadStateOf } from '../../../src/server/library/download-state.js';

function badgeOfFile(file) {
  return statusBadge({ downloadState: downloadStateOf(file) });
}

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('738 外部删除→已删除；主动重下成功→已下载并清除删除标记，历史保留', async (t) => {
  const f = downloadIntegrationFixture(t, {
    transfer: async () => ({ bytes: Buffer.from([8, 8, 8]) }),
  });
  const presence = createPresence({
    repo: f.library.repo,
    pathConfig: { root: () => f.libraryRoot },
  });
  const relPath = '画师甲/8001 p0 画师甲.jpg';
  const abs = path.join(f.libraryRoot, relPath);

  f.service.start();
  const first = await f.service.requestCard({ workId: 8001, pageKey: 'p0' });
  await until(() => f.repo.getTask(first.task.id).status === 'completed');
  f.controls.stop();
  f.controls.resume();
  f.service.start();
  assert.equal(f.history().length, 1, '重下前已有下载历史');
  assert.deepEqual(
    badgeOfFile(f.library.repo.getFile(1, relPath)),
    { label: '✔ 已保存', kind: 'downloaded' },
  );

  fs.rmSync(abs);
  await presence.verifyPresence();
  const deleted = f.library.repo.getFile(1, relPath);
  assert.equal(deleted.present, 0, '核实后标记缺失');
  assert.equal(deleted.owned, 1, '作品记录与下载历史保留');
  assert.deepEqual(badgeOfFile(deleted), { label: '图片已删除', kind: 'deleted' });

  const tasksBefore = f.repo.listTasks().length;
  await tick();
  assert.equal(f.repo.listTasks().length, tasksBefore, '缺失不自动补回/重下');
  assert.equal(fs.existsSync(abs), false, '缺失后不会自动生成文件');

  const redownload = await f.service.requestCard({ workId: 8001, pageKey: 'p0' });
  assert.equal(redownload.created, true, '主动点击重建任务');
  await until(() => f.repo.getTask(redownload.task.id).status === 'completed');

  const restored = f.library.repo.getFile(1, relPath);
  assert.equal(restored.present, 1);
  assert.equal(restored.owned, 1);
  const restoredBadge = badgeOfFile(restored);
  assert.deepEqual(restoredBadge, { label: '✔ 已保存', kind: 'downloaded' });
  assert.equal(fs.existsSync(abs), true);
  assert.equal(f.history().length, 2, '既有下载历史不被替换/清空');
  assert.equal('曾删除' in restoredBadge, false, '不新增曾删除专用提示');
  assert.equal(restoredBadge.label.includes('曾删除'), false);

  assert.equal(f.service.remove, undefined);
  assert.equal(f.service.deleteLocal, undefined);
  assert.equal(f.service.restore, undefined);
  assert.equal(createDownloadRoutes({ service: f.service }).some((route) => /delete|restore/i.test(route.path)), false);
  const libraryRoutes = fs.readFileSync(
    new URL('../../../src/server/library/routes.js', import.meta.url),
    'utf8',
  );
  assert.equal(/method:\s*'DELETE'|unlinkSync|\.unlink\(/.test(libraryRoutes), false, '无软件内删除入口');
});

test('738 删除/恢复只改状态，不强制重排或重筛现有顺序', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '910', postedAt: 500, pages: 2 });
  const newer = env.seed.work({ source: 'Y', sourcePid: '911', postedAt: 600 });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: newer });
  env.seed.localFile({
    artistId,
    relPath: '画师甲/910 p0 画师甲.jpg',
    present: 1,
    owned: 1,
    versionId: env.seed.versionIdOf(workId, 'p0'),
  });

  const keysOf = () => env.view.buildView({}).items.map((card) => `${card.workId}#${card.pageKey ?? ''}`);
  const before = keysOf();
  const file = env.libraryRepo.listFiles(artistId)[0];
  env.libraryRepo.setFilePresent(file.id, 0);
  const afterDelete = keysOf();
  assert.deepEqual(afterDelete, before, '状态变化不触发整瀑布流重排/重筛');
  env.libraryRepo.setFilePresent(file.id, 1);
  const afterRestore = keysOf();
  assert.deepEqual(afterRestore, before);
});
