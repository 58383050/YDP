import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { downloadIntegrationFixture, tick } from '../download/_fixture.js';
import { reach } from '../../_download-task-wait.mjs';
import { createLibraryRoutes } from '../../../src/server/library/routes.js';
import { createRedownload } from '../../../src/server/download/redownload.js';

const clock = () => 1700000000000;

test('907 显式人工重下载已在盘作品产生新任务并保全原图；自动路径仍 local_complete', async (t) => {
  const original = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#123456' } })
    .png()
    .toBuffer();
  let transferBytes = original;
  const f = downloadIntegrationFixture(t, {
    clock,
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '907',
      url: 'https://i.pximg.net/img-original/img/907_p0.png',
      contentKey: null,
    }),
    transfer: async () => ({ bytes: transferBytes }),
  });
  f.db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run();
  const relPath = '画师甲/907 p0 画师甲.png';
  fs.mkdirSync(path.join(f.libraryRoot, '画师甲'), { recursive: true });
  fs.writeFileSync(path.join(f.libraryRoot, relPath), original);
  f.library.repo.upsertFolder({ artistId: 1, relPath: '画师甲' });
  f.library.repo.upsertFile({ artistId: 1, relPath, present: 1, owned: 1 });

  const automatic = await f.service.requestCard({ workId: 907, pageKey: 'p0' });
  assert.equal(automatic.created, false);
  assert.equal(automatic.reason, 'local_complete', '自动路径遇已拥有仍跳过');

  const download = {
    redownload: createRedownload({
      cardsOf: () => [{ workId: 907, pageKey: 'p0', relPath }],
      requestCard: f.service.requestCard,
    }),
  };
  const routes = createLibraryRoutes({ services: { ...f.library, download } });
  const endpoint = routes.find((route) => route.method === 'POST' && route.path === '/api/library/redownload');
  const result = await endpoint.handler({ body: { relPath, force: true } });
  assert.equal(result.created, true, '显式人工重下载必须建新任务');
  assert.notEqual(result.taskId, undefined);
  const task = f.repo.getTask(result.taskId);
  assert.equal(task.angle, 0);
  assert.match(task.target_rel_path, /画师甲\/907 p0 画师甲.*\.png$/);

  transferBytes = await sharp({ create: { width: 1000, height: 700, channels: 3, background: '#654321' } })
    .png()
    .toBuffer();
  f.service.start();
  for (let i = 0; i < 20 && f.repo.getTask(task.id).status !== 'completed'; i += 1) {
    await tick();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  await reach(f.repo, task.id, 'completed');
  assert.notEqual(task.target_rel_path, relPath, '新产物走替代名，不覆盖原图');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, relPath)), original, '原图字节保留');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, task.target_rel_path)), transferBytes);
});
