// 89 (G-CAND-95)：32MiB=33,554,432 字节同尺寸小版本优先（面板呈现「可能有损」）；无阈值/带宽配置 UI。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-89-' });

test('89 下载面板 HTTP 输出携带 lossy 标记且偏好白名单无大小阈值/带宽上限配置', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed')").run();
    db.prepare('INSERT INTO work (id, created_at) VALUES (10, 1000)').run();
    db.prepare(
      `INSERT INTO download_task
         (artist_id, work_id, page_index, source, url, ext, target_rel_path, status, attempts, lossy, run_epoch, created_at, updated_at)
       VALUES (1, 10, 0, 'Y', 'https://files.yande.re/jpeg/1/small.jpg', 'jpg', 'a/1.jpg', 'running', 0, 1, 1, 1000, 1000)`,
    ).run();
  } finally {
    db.close();
  }

  const panel = await srv.request('GET', '/api/download/panel');
  assert.equal(panel.status, 200);
  assert.equal(panel.body.running.length, 1);
  assert.equal(panel.body.running[0].lossy, 1);

  for (const forbiddenPref of ['downloadSizeThreshold', 'download_size_threshold', 'maxDownloadBytes', 'bandwidthLimit']) {
    const res = await srv.request('GET', `/api/ui-prefs/${forbiddenPref}`);
    assert.equal(res.status, 404, `不得提供阈值/带宽配置偏好键：${forbiddenPref}`);
  }

  const panelVue = fs.readFileSync(path.join(REPO_ROOT, 'src/web/waterfall/DownloadPanel.vue'), 'utf8');
  assert.ok(panelVue.includes('可能有损'), 'DownloadPanel.vue 必须呈现「可能有损」文案');
  assert.equal(/downloadSizeThreshold|33554432.*input|带宽上限/i.test(panelVue), false, '无阈值/带宽配置 UI');
});
