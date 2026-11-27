// 87 (G-CAND-93)：不增加将正式下载原图在软件内部复制到额外壁纸整理文件夹的入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('87 瀑布流与下载/库域无复制到额外壁纸整理文件夹的入口', () => {
  const files = [
    'src/web/waterfall/CardActions.vue',
    'src/web/waterfall/CardContextMenu.vue',
    'src/web/waterfall/PreviewToolbar.vue',
    'src/web/waterfall/DownloadPanel.vue',
    'src/server/download/routes.js',
    'src/server/library/routes.js',
  ];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/壁纸|wallpaper|copyToWallpaper/i.test(text), false, `${rel} 不得含壁纸整理复制入口`);
  }
});
