// 800：保留下载内容与待确认状态，下次打开可继续处理（重启后持久化原始 tier/angle 与临时字节）。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

const NOT_IMAGE = Buffer.from('<html>blocked</html>');

test('800 重启恢复：新进程只凭持久表与待确认目录就能列出并按原 tier/angle 确认入库且计入完成', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-800-' });
  const pendingDir = path.join(srv.dataDir, 'restore-pending');
  fs.mkdirSync(pendingDir, { recursive: true });
  const tempFile = 'pending-8501.bin';
  fs.writeFileSync(path.join(pendingDir, tempFile), NOT_IMAGE);

  const targetRelPath = '画师甲/2/8501 p0 画师甲.png';
  const db = srv.openDb();
  db.exec("INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed')");
  const taskId = Number(db.prepare(`
    INSERT INTO download_task (artist_id, work_id, page_key, page_index, url, ext, target_rel_path, tier, angle, status, run_epoch, created_at, updated_at)
    VALUES (1, 8501, 'p0', 0, 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/8501_p0.png', 'png', ?, 2, 180, 'aborted', 1, 1000, 1000)
  `).run(targetRelPath).lastInsertRowid);
  db.prepare(`
    INSERT INTO restore_pending (task_id, artist_id, work_id, page_key, tier, angle, target_rel_path, temp_path, reason, status)
    VALUES (?, 1, 8501, 'p0', 2, 180, ?, ?, 'download_not_image', 'pending')
  `).run(taskId, targetRelPath, tempFile);
  db.close();

  await srv.restart();

  const listRes = await srv.request('GET', '/api/restore/pending');
  assert.equal(listRes.status, 200, listRes.text);
  assert.deepEqual(listRes.body.items, [{ id: 1, workId: 8501, pageKey: 'p0', reason: 'download_not_image' }]);

  const confirmRes = await srv.request('POST', '/api/restore/pending/1/confirm');
  assert.equal(confirmRes.status, 200, confirmRes.text);
  assert.equal(confirmRes.body.fileRelPath, targetRelPath);

  const abs = path.join(srv.libraryRoot, targetRelPath);
  assert.equal(fs.readFileSync(abs).equals(NOT_IMAGE), true, '重启后临时字节仍在并可入库');
  assert.equal(fs.readFileSync(`${abs}.rot`, 'utf8').trim(), '180', '重启后仍按持久化角度写 .rot 边车');

  const checkDb = srv.openDb({ readOnly: true });
  assert.equal(checkDb.prepare('SELECT status FROM download_task WHERE id = ?').get(taskId).status, 'completed');
  assert.equal(checkDb.prepare('SELECT owned FROM local_file WHERE artist_id = 1 AND rel_path = ?').get(targetRelPath).owned, 1);
  assert.deepEqual(fs.readdirSync(pendingDir), []);
});
