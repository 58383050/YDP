// 717 (GM-077)：TopBar 入口打开挂载于 App.vue 的 DownloadPanel，开合态独立于侧栏 getPanelUi()。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getPanelUi, isDownloadPanelOpen, setDownloadPanelOpen, toggleDownloadPanel } from '../../../src/web/shell/store.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('717 store.js 独立管理 downloadPanelOpen，TopBar 与 App 接线 DownloadPanel', () => {
  assert.equal('downloadPanelOpen' in getPanelUi(), false, '下载面板开合态不放进侧栏 getPanelUi()');
  setDownloadPanelOpen(false);
  assert.equal(isDownloadPanelOpen(), false);
  toggleDownloadPanel();
  assert.equal(isDownloadPanelOpen(), true);
  setDownloadPanelOpen(false);

  const topbar = fs.readFileSync(path.join(ROOT, 'src/web/shell/TopBar.vue'), 'utf8');
  assert.equal(topbar.includes('尚未建立（@B06）'), false, 'TopBar downloads 占位提示必须移除');
  assert.match(topbar, /toggleDownloadPanel/);

  const app = fs.readFileSync(path.join(ROOT, 'src/web/App.vue'), 'utf8');
  assert.match(app, /DownloadPanel/);
  assert.match(app, /isDownloadPanelOpen/);

  const panel = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/DownloadPanel.vue'), 'utf8');
  assert.match(panel, /data-testid="download-panel"/);
  assert.match(panel, /data-testid="download-panel-badge"/);
  assert.match(panel, /fetchDownloadPanel/);
});
