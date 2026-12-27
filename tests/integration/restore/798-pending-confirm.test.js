// 798：疑似异常下载结果展示候选内容并由用户手动决定是否保存；确认前不算成功，确认后入库并计入下载完成历史与统计。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';
import { restoreFixture, until, NOT_IMAGE, goodImage } from './_fixture.js';

const asNotImage = async () => ({ bytes: NOT_IMAGE });

function seedPending(srv, { workId, pageKey = 'p0', tier = null, angle = 0, targetRelPath, bytes, reason = 'download_not_image' }) {
  const pendingDir = path.join(srv.dataDir, 'restore-pending');
  fs.mkdirSync(pendingDir, { recursive: true });
  const tempName = `pending-${workId}-${Date.now()}-${Math.random().toString(16).slice(2)}.bin`;
  fs.writeFileSync(path.join(pendingDir, tempName), bytes);
  const db = srv.openDb();
  db.exec("INSERT OR IGNORE INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed')");
  const taskId = Number(db.prepare(`
    INSERT INTO download_task (artist_id, work_id, page_key, page_index, url, ext, target_rel_path, tier, angle, status, run_epoch, created_at, updated_at)
    VALUES (1, ?, ?, 0, ?, 'png', ?, ?, ?, 'aborted', 1, 1000, 1000)
  `).run(workId, pageKey, `https://i.pximg.net/${workId}.png`, targetRelPath, tier, angle).lastInsertRowid);
  const id = Number(db.prepare(`
    INSERT INTO restore_pending (task_id, artist_id, work_id, page_key, tier, angle, target_rel_path, temp_path, reason, status)
    VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(taskId, workId, pageKey, tier, angle, targetRelPath, tempName, reason).lastInsertRowid);
  db.close();
  return { id, taskId, pendingDir };
}

test('798 非图像字节：登记待确认、任务终止、确认前库内无任何成功记录', async (t) => {
  const f = restoreFixture(t, { transfer: asNotImage });
  const res = await f.service.requestCard({ workId: 8101, pageKey: 'p0', tier: 3, angle: 90 });
  await until(() => !['running', 'pending'].includes(f.repo.getTask(res.task.id).status));

  assert.equal(f.repo.getTask(res.task.id).status, 'aborted', '确认前不是 completed');
  assert.deepEqual(f.library.repo.listFiles(1), [], '确认前不计成功、不写 owned');
  assert.deepEqual(f.repo.listHistory(), [], '确认前不计入下载历史');
  assert.deepEqual(f.restore.pending.list(), [{ id: 1, workId: 8101, pageKey: 'p0', reason: 'download_not_image' }]);
  assert.equal(fs.readFileSync(path.join(f.pendingDir, fs.readdirSync(f.pendingDir)[0])).equals(NOT_IMAGE), true);
});

test('798 确认：临时字节按命名规则与 .rot 边车移入正式库，upsertFile 计成功且原任务转为 completed 计入历史', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-798-confirm-' });
  const targetRelPath = '画师甲/3/8102 p0 画师甲.png';
  const { id, taskId, pendingDir } = seedPending(srv, {
    workId: 8102, tier: 3, angle: 90, targetRelPath, bytes: NOT_IMAGE,
  });

  const res = await srv.request('POST', `/api/restore/pending/${id}/confirm`);
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.fileRelPath, targetRelPath);

  const abs = path.join(srv.libraryRoot, targetRelPath);
  assert.equal(fs.readFileSync(abs).equals(NOT_IMAGE), true);
  assert.equal(fs.readFileSync(`${abs}.rot`, 'utf8').trim(), '90');

  const db = srv.openDb({ readOnly: true });
  const row = db.prepare('SELECT owned, present FROM local_file WHERE artist_id = 1 AND rel_path = ?').get(targetRelPath);
  assert.equal(row.owned, 1);
  assert.equal(row.present, 1);
  assert.equal(db.prepare('SELECT status FROM download_task WHERE id = ?').get(taskId).status, 'completed');

  const panelRes = await srv.request('GET', '/api/download/panel');
  assert.equal(panelRes.status, 200, panelRes.text);
  assert.deepEqual(panelRes.body.history.map((h) => h.workId), [8102]);
  assert.equal(panelRes.body.badge.completed, 1);

  assert.deepEqual((await srv.request('GET', '/api/restore/pending')).body.items, []);
  assert.deepEqual(fs.readdirSync(pendingDir), [], '待确认临时字节随确认移走');
});

test('798 HTTP：候选内容端点按内容返回纯文本或图像字节，确认/删除/重试端点作用于 id', async (t) => {
  const full = await goodImage();
  const truncated = full.subarray(0, Math.floor(full.length / 2));
  const srv = await startServer(t, { prefix: 'r275-798-http-' });
  const first = seedPending(srv, {
    workId: 8103, targetRelPath: '画师甲/8103 p0 画师甲.png', bytes: NOT_IMAGE,
  });
  const second = seedPending(srv, {
    workId: 8104, targetRelPath: '画师甲/8104 p0 画师甲.png', bytes: truncated, reason: 'download_integrity_rejected',
  });

  const listed = await srv.request('GET', '/api/restore/pending');
  assert.equal(listed.status, 200);
  assert.deepEqual(Object.keys(listed.body.items[0]).sort(), ['id', 'pageKey', 'reason', 'workId']);

  const textRes = await srv.request('GET', `/api/restore/pending/${first.id}/content`);
  assert.equal(textRes.status, 200);
  assert.match(textRes.headers.get('content-type'), /^text\/plain/);
  assert.equal(textRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(textRes.text, NOT_IMAGE.toString('utf8'));

  const imgRes = await srv.request('GET', `/api/restore/pending/${second.id}/content`);
  assert.equal(imgRes.status, 200);
  assert.equal(imgRes.headers.get('content-type'), 'image/png');
  assert.equal(imgRes.buffer.equals(truncated), true);

  assert.equal((await srv.request('GET', '/api/restore/pending/999/content')).status, 404);
  assert.equal((await srv.request('POST', '/api/restore/pending/999/confirm')).status, 404);
  assert.equal((await srv.request('POST', '/api/restore/pending/abc/discard')).status, 400);
  const ok = await srv.request('POST', `/api/restore/pending/${first.id}/confirm`);
  assert.equal(ok.status, 200);
  assert.equal((await srv.request('POST', `/api/restore/pending/${first.id}/confirm`)).status, 404, '终态行不可重复确认');
});

test('798 同名碰撞改名确认：-1 落盘后下载历史与面板显示实际保存路径与字节数', async (t) => {
  const good = await goodImage();
  const srv = await startServer(t, { prefix: 'r275-798-collision-' });
  const targetRelPath = '画师甲/9501 p0 画师甲.png';
  const { id, taskId } = seedPending(srv, {
    workId: 9501, angle: 90, targetRelPath, bytes: NOT_IMAGE,
  });

  // Simulate an already-completed file occupying the original target path.
  const absOriginal = path.join(srv.libraryRoot, targetRelPath);
  fs.mkdirSync(path.dirname(absOriginal), { recursive: true });
  fs.writeFileSync(absOriginal, good);
  const db = srv.openDb();
  db.prepare(`
    INSERT INTO download_task (artist_id, work_id, page_key, page_index, url, ext, target_rel_path, file_size, status, run_epoch, created_at, updated_at, completed_at)
    VALUES (1, 9501, 'p0', 0, 'https://i.pximg.net/9501.png', 'png', ?, ?, 'completed', 1, 2000, 2000, 2000)
  `).run(targetRelPath, good.length);
  db.prepare('INSERT INTO local_file (artist_id, rel_path, owned, present) VALUES (1, ?, 1, 1)').run(targetRelPath);
  db.close();

  const res = await srv.request('POST', `/api/restore/pending/${id}/confirm`, {});
  assert.equal(res.status, 200, res.text);
  const saved = res.body.fileRelPath;
  assert.notEqual(saved, targetRelPath);
  assert.equal(fs.readFileSync(path.join(srv.libraryRoot, saved)).equals(NOT_IMAGE), true);

  const panelRes = await srv.request('GET', '/api/download/panel');
  assert.equal(panelRes.status, 200, panelRes.text);
  const panelItem = panelRes.body.history.find((x) => x.id === taskId);
  assert.equal(panelItem.fileRelPath, saved);
  assert.equal(panelRes.body.badge.completed, 1);

  const checkDb = srv.openDb({ readOnly: true });
  const row = checkDb.prepare('SELECT target_rel_path, file_size FROM download_task WHERE id = ?').get(taskId);
  assert.equal(row.target_rel_path, saved);
  assert.equal(row.file_size, NOT_IMAGE.length);
});
