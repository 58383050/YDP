// 732 (GM-284) + 736 (GM-299)：DOWNLOAD_CHANGED SSE 广播 → stream-wiring → download-events.onDownloadChanged → 面板与瀑布流角标原地刷新。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { publishDownloadEvent, onDownloadChanged } from '../../../src/web/shell/download-events.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-732-' });

test('732/736 真实服务 SSE 推送 download-changed 且前端 stream-wiring 与重连补取联通', async () => {
  const srv = getServer();
  const db = srv.openDb();
  let taskId;
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{\"P\":\"goneArtist\"}', 'confirmed')").run();
    db.prepare("INSERT INTO artist_folder (artist_id, rel_path) VALUES (1, 'goneArtist')").run();
    db.prepare('INSERT INTO work (id, created_at) VALUES (10, 1000)').run();
    const info = db.prepare(
      `INSERT INTO download_task
         (artist_id, work_id, page_index, source, url, ext, target_rel_path, status, run_epoch, created_at, updated_at)
       VALUES (1, 10, 0, 'P', 'https://example.test/10.jpg', 'jpg', 'goneArtist/10.jpg', 'pending', 1, 1000, 1000)`,
    ).run();
    taskId = Number(info.lastInsertRowid);
  } finally {
    db.close();
  }

  const sse = await srv.openSse('/api/artist-panel/stream');
  // 缺失画师目录重扫会经 removal → abortForArtist 真实中止未完成下载任务并推送 download-changed SSE。
  const rescanRes = await srv.request('POST', '/api/library/rescan', {});
  assert.equal(rescanRes.status, 200, `rescan failed: ${rescanRes.status} ${rescanRes.text}`);
  const evt = await sse.waitEvent((e) => e.event === 'download-changed', 5000);
  assert.equal(evt.event, 'download-changed');
  assert.equal(evt.data.kind, 'artist-aborted');

  const checkDb = srv.openDb({ readOnly: true });
  try {
    assert.equal(checkDb.prepare('SELECT status FROM download_task WHERE id = ?').get(taskId)?.status, 'aborted');
  } finally {
    checkDb.close();
  }

  const received = [];
  const off = onDownloadChanged((detail) => received.push(detail));
  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent: () => {}, flush: () => {} },
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision() {},
    onDownload: publishDownloadEvent,
  });
  handlers['download-changed']({ data: evt.raw });
  handlers.open();
  off();
  assert.equal(received[0].kind, evt.data.kind);
  assert.deepEqual(received[1], { kind: 'reconnect' });

  const wfPage = fs.readFileSync(path.join(REPO_ROOT, 'src/web/waterfall/WaterfallPage.vue'), 'utf8');
  assert.match(wfPage, /onDownloadChanged/);
  assert.match(wfPage, /syncDownloadStates/);
});
