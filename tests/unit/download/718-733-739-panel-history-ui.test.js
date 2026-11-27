// 718 (GM-078) / 733 (GM-285) / 739 (GM-318)：DownloadPanel 运行/失败常显，本次运行历史可展开，无清空按钮或额外历史页。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('718/733/739 DownloadPanel 呈现运行中/失败与可展开本次历史，无清空历史按钮', () => {
  const panel = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/DownloadPanel.vue'), 'utf8');
  assert.match(panel, /data-testid="download-running-list"/);
  assert.match(panel, /data-testid="download-history-toggle"/);
  assert.match(panel, /data-testid="download-history-list"/);
  assert.equal(/清空历史|clearHistory|clear-history/i.test(panel), false, '739 无新增清空按钮');
});
