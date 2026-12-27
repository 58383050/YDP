// 71 (G-CAND-77)：正式下载按图片维取源（Y>P>D），P 临时不可达时不降级 D；预览与下载面板不新增临时回退状态。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-71-' });

test('71 P 临时不可达时不降级改从 D 建下载任务，瀑布流与下载面板不含回退平台状态字段', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{\"P\":\"甲\"}', 'confirmed')").run();
    db.prepare("INSERT INTO account (id, artist_id, platform, account_uid, status) VALUES (1, 1, 'P', 'u1', 'active')").run();
    db.prepare('INSERT INTO artist_selection (artist_id) VALUES (1)').run();
    db.prepare("INSERT INTO artist_folder (artist_id, rel_path) VALUES (1, 'artistA')").run();
    db.prepare('INSERT INTO work (id, created_at) VALUES (1, 1000)').run();
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (1, 'P', '100', 'available')").run();
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (1, 'D', '200', 'available')").run();
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (1, 'P', '100', 'p0', 1000)").run();
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (1, 'D', '200', 'p0', 1000)").run();
  } finally {
    db.close();
  }

  // 未登录 P 会话属于临时不可达（requires_login），请求下载不得改从 D 建任务。
  const req = await srv.request('POST', '/api/download/request', { workId: 1, pageKey: 'p0' });
  assert.ok(req.status === 200 || req.status === 400, `unexpected status ${req.status}: ${req.text}`);
  if (req.status === 200) {
    assert.equal(req.body.created, false, 'P 临时失败不得创建 D 源下载任务');
  }

  const checkDb = srv.openDb({ readOnly: true });
  try {
    const tasks = checkDb.prepare("SELECT source FROM download_task WHERE source = 'D'").all();
    assert.deepEqual(tasks, [], 'P 临时失败时不得降级创建 D 源任务');
  } finally {
    checkDb.close();
  }

  const wf = await srv.request('GET', '/api/waterfall?artistId=1');
  assert.equal(wf.status, 200);
  assert.equal(/previewSource|fallbackSource/i.test(JSON.stringify(wf.body)), false);

  const panel = await srv.request('GET', '/api/download/panel');
  assert.equal(panel.status, 200);
  assert.equal(/previewSource|fallbackSource/i.test(JSON.stringify(panel.body)), false);
});

test('71 高清预览与下载面板不新增实际取图平台或临时回退专门可见状态', () => {
  const uiFiles = [
    'src/web/waterfall/PreviewDialog.vue',
    'src/web/waterfall/PreviewImage.vue',
    'src/web/waterfall/PreviewToolbar.vue',
    'src/web/waterfall/DownloadPanel.vue',
  ];
  for (const rel of uiFiles) {
    const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.equal(/实际取图平台|临时回退|previewSource|fallbackSource/i.test(text), false, `${rel} 不得新增预览取图平台/临时回退可见状态`);
  }
});
