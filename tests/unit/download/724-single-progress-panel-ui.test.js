// 724 (GM-202)：单一可展开下载进度面板，不复制第二套进度控件。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('724 全仓只存在一套 DownloadPanel 进度面板，App.vue 单一挂载', () => {
  const wfDir = path.join(ROOT, 'src/web/waterfall');
  const panelFiles = fs.readdirSync(wfDir).filter((f) => /Download.*Panel.*\.vue$/i.test(f));
  assert.deepEqual(panelFiles, ['DownloadPanel.vue']);

  const app = fs.readFileSync(path.join(ROOT, 'src/web/App.vue'), 'utf8');
  const matches = app.match(/<DownloadPanel\b/g) ?? [];
  assert.equal(matches.length, 1);
});
