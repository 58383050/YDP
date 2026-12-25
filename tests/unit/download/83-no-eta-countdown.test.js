// 83 (G-CAND-89)：不新增后台抓取、原图下载任务的预计剩余时间 ETA / 倒计时。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-83-' });

test('83 下载面板 HTTP 出料不含 ETA 或倒计时字段', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed')").run();
    db.prepare('INSERT INTO work (id, created_at) VALUES (10, 1000)').run();
    db.prepare(
      `INSERT INTO download_task
         (artist_id, work_id, page_index, source, url, ext, target_rel_path, status, attempts, lossy, run_epoch, created_at, updated_at)
       VALUES (1, 10, 0, 'P', 'https://example.test/10.jpg', 'jpg', 'a/1.jpg', 'running', 0, 0, 1, 1000, 1000)`,
    ).run();
  } finally {
    db.close();
  }

  const panel = await srv.request('GET', '/api/download/panel');
  assert.equal(panel.status, 200);
  assert.equal(panel.body.running.length, 1);
  const itemKeys = Object.keys(panel.body.running[0]);
  assert.equal(itemKeys.some((k) => /eta|remaining|countdown/i.test(k)), false);
});

test('83 前端下载面板与端口监控 UI 不含 ETA 或倒计时文案', () => {
  const uiFiles = [
    'src/web/waterfall/DownloadPanel.vue',
    'src/web/dashboard/PortCard.vue',
    'src/web/dashboard/PortMonitorPage.vue',
  ];
  for (const rel of uiFiles) {
    const raw = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    const text = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
    assert.equal(/预计剩余|倒计时|remainingSeconds|\beta\b/i.test(text), false, `${rel} 不得含 ETA/倒计时`);
  }
});
