// 87 (G-CAND-93)：不增加将正式下载原图在软件内部复制到额外壁纸整理文件夹的入口。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-87-' });

test('87 下载与库域 HTTP 路由无复制到额外壁纸整理文件夹的入口', async () => {
  const srv = getServer();
  for (const [method, urlPath] of [
    ['POST', '/api/download/wallpaper'],
    ['POST', '/api/download/copy-to-wallpaper'],
    ['POST', '/api/library/wallpaper'],
    ['POST', '/api/library/copy-to-wallpaper'],
    ['GET', '/api/library/wallpaper'],
  ]) {
    const res = await srv.request(method, urlPath, method === 'POST' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `不得含壁纸整理复制入口：${method} ${urlPath}`);
  }
});

test('87 瀑布流前端入口无壁纸整理复制按钮', () => {
  const files = [
    'src/web/waterfall/CardActions.vue',
    'src/web/waterfall/CardContextMenu.vue',
    'src/web/waterfall/PreviewToolbar.vue',
    'src/web/waterfall/DownloadPanel.vue',
  ];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.equal(/壁纸|wallpaper|copyToWallpaper/i.test(text), false, `${rel} 不得含壁纸整理复制入口`);
  }
});
