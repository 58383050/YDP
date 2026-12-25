// 83 (G-CAND-89)：不新增后台抓取、原图下载任务的预计剩余时间 ETA / 倒计时。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildPanel } from '../../../src/server/download/panel.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('83 下载面板出料与 UI 不含 ETA 或倒计时字段', () => {
  const panel = buildPanel({
    tasks: [
      { id: 1, artist_id: 1, work_id: 10, page_index: 0, status: 'running', attempts: 0, ext: 'jpg', lossy: 0, target_rel_path: 'a/1.jpg', run_epoch: 1 },
    ],
    runEpoch: 1,
  });
  const itemKeys = Object.keys(panel.running[0]);
  assert.equal(itemKeys.some((k) => /eta|remaining|countdown/i.test(k)), false);

  const uiFiles = [
    'src/web/waterfall/DownloadPanel.vue',
    'src/web/dashboard/PortCard.vue',
    'src/web/dashboard/PortMonitorPage.vue',
  ];
  for (const rel of uiFiles) {
    const raw = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const text = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
    assert.equal(/预计剩余|倒计时|remainingSeconds|\beta\b/i.test(text), false, `${rel} 不得含 ETA/倒计时`);
  }
});
