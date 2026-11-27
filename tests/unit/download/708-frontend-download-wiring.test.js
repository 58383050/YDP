// 708 (GM-022) + REQ-D019-1：前端点击入口（CardActions/DownloadTierMenu 2/3/4、WaterfallPage、PreviewDialog）接线到 submitDownload。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { submitDownload } from '../../../src/web/waterfall/download-actions.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('708 download-actions.js 仅负责点击提交与回执，且使用同源 /api/download/request', () => {
  const actions = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/download-actions.js'), 'utf8');
  assert.match(actions, /export async function submitDownload\b/);
  assert.match(actions, /fetch\(['"]\/api\/download\/request['"]/);
  assert.equal(actions.includes('/api/download/panel'), false, '面板只读不与点击命令混在同一模块');
});

test('708 CardActions 与 PreviewToolbar 共用 DownloadTierMenu 2/3/4，WaterfallPage 与 PreviewDialog 接实下载', () => {
  const cardActions = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/CardActions.vue'), 'utf8');
  assert.match(cardActions, /DownloadTierMenu/);
  assert.match(cardActions, /testid-prefix="card-download"/);

  const previewToolbar = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/PreviewToolbar.vue'), 'utf8');
  assert.match(previewToolbar, /DownloadTierMenu/);
  assert.match(previewToolbar, /testid-prefix="preview-download"/);

  const wfPage = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallPage.vue'), 'utf8');
  assert.equal(/download\(\)\s*\{\}/.test(wfPage), false, 'WaterfallPage.download 不得为空占位');
  assert.match(wfPage, /submitDownload/);

  const previewDialog = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/PreviewDialog.vue'), 'utf8');
  assert.equal(previewDialog.includes('执行未接入（@B06）'), false, 'PreviewDialog 不得保留未接入占位文案');
  assert.match(previewDialog, /submitDownload/);
});

test('708 submitDownload 按真实 fetch 响应格式化回执（含 local_complete 200 与 source_deferred 200）', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });

  globalThis.fetch = async () => Response.json({ created: true, task: { id: 1 } });
  const ok = await submitDownload({ workId: 10, pageKey: null, tier: 3, angle: 90 });
  assert.match(ok.notice, /已加入下载队列（档位 3）/);

  globalThis.fetch = async () => Response.json({ created: false, reason: 'local_complete' });
  const done = await submitDownload({ workId: 10, pageKey: null, tier: 3, angle: 90 });
  assert.match(done.notice, /该图片已下载（档位 3）/);

  globalThis.fetch = async () => Response.json({ created: false, reason: 'source_deferred' });
  const deferred = await submitDownload({ workId: 10, pageKey: null, tier: 3, angle: 90 });
  assert.match(deferred.notice, /自动重试（档位 3）/);
});
