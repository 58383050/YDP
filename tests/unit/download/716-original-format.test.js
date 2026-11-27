// 716：正式下载文件保持原始格式，不做自动格式转换。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createHandler } from '../../../src/server/http.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { listenFree } from '../../integration/_listen.js';
import { downloadFixture, tick } from './_fixture.js';

test('716 正式请求落盘字节与来源一致、扩展名与历史读面保持原格式', async (t) => {
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
  const webpBytes = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
  const f = downloadFixture(t, {
    resolveCard: async (card) => {
      if (card.workId === 144510338) {
        return {
          artistId: 1,
          artistName: '画师甲',
          sourcePid: '144510338',
          url: 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/144510338_p0.png',
        };
      }
      return {
        artistId: 1,
        artistName: '画师甲',
        sourcePid: '144510339',
        url: 'https://files.yande.re/image/144510339.webp',
      };
    },
    transfer: async (task) => ({ bytes: task.ext === 'png' ? pngBytes : webpBytes }),
  });

  const server = http.createServer(
    createHandler({ routes: createDownloadRoutes({ service: f.service }), staticRoot: null }),
  );
  const port = await listenFree(server);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${port}`;

  f.service.start();
  const resPng = await fetch(`${base}/api/download/request`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ workId: 144510338, pageKey: 'p0', tier: 'hd', angle: 0 }),
  });
  assert.equal(resPng.status, 200);
  const { task: pngTask } = await resPng.json();

  const resWebp = await fetch(`${base}/api/download/request`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ workId: 144510339, pageKey: null, tier: 'hd', angle: 0 }),
  });
  assert.equal(resWebp.status, 200);
  const { task: webpTask } = await resWebp.json();

  await tick();
  await tick();

  const donePng = f.repo.getTask(pngTask.id);
  assert.equal(donePng.status, 'completed');
  assert.equal(donePng.ext, 'png');
  assert.equal(path.extname(donePng.target_rel_path), '.png');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, donePng.target_rel_path)), pngBytes, 'PNG 原始字节未转换');

  const doneWebp = f.repo.getTask(webpTask.id);
  assert.equal(doneWebp.status, 'completed');
  assert.equal(doneWebp.ext, 'webp');
  assert.equal(path.extname(doneWebp.target_rel_path), '.webp');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, doneWebp.target_rel_path)), webpBytes, 'WEBP 原始字节未转换');

  const history = f.service.history();
  assert.deepEqual(history.map((item) => item.ext).sort(), ['png', 'webp']);
});
