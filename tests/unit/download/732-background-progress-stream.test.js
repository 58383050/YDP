// 732 (GM-284) + 736 (GM-299)：DOWNLOAD_CHANGED SSE 广播 → stream-wiring → download-events.onDownloadChanged → 面板与瀑布流角标原地刷新。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DOWNLOAD_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { publishDownloadEvent, onDownloadChanged } from '../../../src/web/shell/download-events.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('732/736 SSE DOWNLOAD_CHANGED 常量、stream-wiring 与 download-events 完整联通（含重连补取）', () => {
  assert.equal(DOWNLOAD_CHANGED, 'download-changed');

  const received = [];
  const off = onDownloadChanged((detail) => {
    received.push(detail);
  });
  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent: () => {}, flush: () => {} },
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision() {},
    onDownload: publishDownloadEvent,
  });
  handlers[DOWNLOAD_CHANGED]({ data: '{"kind":"task"}' });
  handlers.open();
  off();
  assert.deepEqual(received, [
    { kind: 'task' },
    { kind: 'reconnect' },
  ]);

  const wfPage = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallPage.vue'), 'utf8');
  assert.match(wfPage, /onDownloadChanged/);
  assert.match(wfPage, /syncDownloadStates/);
});
