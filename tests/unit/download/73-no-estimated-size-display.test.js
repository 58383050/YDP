// 73 (G-CAND-79)：不新增正式原图下载前的预计像素尺寸或预计文件大小展示。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('73 卡片、预览工具条与下载面板不展示下载前预计像素尺寸或预计文件大小', () => {
  const uiFiles = [
    'src/web/waterfall/CardActions.vue',
    'src/web/waterfall/WaterfallCard.vue',
    'src/web/waterfall/PreviewToolbar.vue',
    'src/web/waterfall/DownloadPanel.vue',
  ];
  for (const rel of uiFiles) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/预计尺寸|预计大小|estimatedSize|estimatedDimensions/i.test(text), false, `${rel} 不得展示预计尺寸/大小`);
  }
});
