// 89 (G-CAND-95)：32MiB=33,554,432 字节同尺寸小版本优先（面板呈现「可能有损」）；无合格小版则流式下载，无 64MiB/30s 硬上限、无阈值/带宽配置 UI。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { selectDownloadVersion } from '../../../src/server/download/source-selection.js';
import { buildPanel } from '../../../src/server/download/panel.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('89 32MiB 同尺寸小版本优先且面板带 lossy 并由 DownloadPanel 呈现「可能有损」', () => {
  const chosen = selectDownloadVersion({
    url: 'https://files.yande.re/image/1/orig.png',
    ext: 'png',
    originalSize: 33554433,
    candidates: [
      { type: 'original', url: 'https://files.yande.re/image/1/orig.png', size: 33554433, width: 3000, height: 4000 },
      { type: 'jpeg', url: 'https://files.yande.re/jpeg/1/small.jpg', size: 8000000, width: 3000, height: 4000 },
      { type: 'sample', url: 'https://files.yande.re/sample/1/sample.jpg', size: 500000, width: 1500, height: 2000 },
    ],
  });
  assert.equal(chosen.lossy, true);
  assert.match(chosen.url, /small\.jpg/);

  const panel = buildPanel({
    tasks: [
      { id: 1, artist_id: 1, work_id: 10, page_index: 0, status: 'running', attempts: 0, ext: 'jpg', lossy: 1, target_rel_path: 'a/1.jpg', run_epoch: 1 },
    ],
    runEpoch: 1,
  });
  assert.equal(panel.running[0].lossy, 1);

  const panelVue = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/DownloadPanel.vue'), 'utf8');
  assert.ok(panelVue.includes('可能有损'), 'DownloadPanel.vue 必须呈现「可能有损」文案');
  assert.equal(/downloadSizeThreshold|33554432.*input|带宽上限/i.test(panelVue), false, '无阈值/带宽配置 UI');
});
