import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

function webFiles(dir = path.join(REPO_ROOT, 'src', 'web')) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...webFiles(full));
    else if (/\.(js|mjs|vue)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test('B11-seq1074 无跨画师共享专项、AI 分类与软件内删原图，保留受控恢复与安全退出', async (t) => {
  const webText = webFiles().map((file) => fs.readFileSync(file, 'utf8')).join('\n');
  assert.equal(/cross[-_ ]?artist[-_ ]?(share|sharing)|crossArtistShare/i.test(webText), false, '前端不得新增跨画师共享专项');
  assert.equal(/deleteOriginal|deleteLocal|removeOriginal|delete_source/i.test(webText), false, '前端不得新增软件内删除原图');
  assert.equal(/ai[-_ ]?(classif|categor)/i.test(webText), false, '前端不得新增 AI 图片特殊分类');

  const srv = await startServer(t, { prefix: 'r275-b11-seq1074-' });

  for (const [method, routePath] of [
    ['GET', '/api/share'],
    ['POST', '/api/share'],
    ['GET', '/api/sharing'],
    ['POST', '/api/cross-artist-share'],
    ['POST', '/api/ai/classify'],
    ['POST', '/api/classify'],
    ['POST', '/api/categorize'],
    ['POST', '/api/library/delete-original'],
    ['DELETE', '/api/library/file'],
    ['DELETE', '/api/library/original'],
    ['POST', '/api/works/remove-original'],
    ['DELETE', '/api/works/1'],
  ]) {
    const res = await srv.request(method, routePath, method === 'POST' ? {} : undefined);
    assert.equal(res.status, 404, `不得注册共享/特殊分类/删除原图路由：${method} ${routePath}`);
  }

  const redownload = await srv.request('POST', '/api/library/redownload', {});
  assert.equal(redownload.status, 400, '保留本地重下端点');
  assert.equal(redownload.body?.error, 'rel_path_required');

  // 创建本地正式原图文件与绑定账号，验证移除账号/画师不删除正式原图，且重启后恢复中断任务。
  const now = Date.now();
  const seededAt = now - 60_000;
  const relDir = 'KeepOriginalArtist';
  const relPath = path.join(relDir, 'sample.png');
  const absDir = path.join(srv.libraryRoot, relDir);
  const absFile = path.join(srv.libraryRoot, relPath);
  fs.mkdirSync(absDir, { recursive: true });
  fs.writeFileSync(absFile, Buffer.from('original-image-bytes'));

  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'KeepOriginalArtist', 'current', 'Y')").run(artistId);
  const accountId = Number(db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin) VALUES (?, 'Y', 'keep-u1', 'KeepOriginalArtist', 'active', 'manual')",
  ).run(artistId).lastInsertRowid);
  db.prepare('INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)').run(artistId, relDir);
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (?, ?, 1, 1)').run(artistId, relPath);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b11-1074', 'incremental', 'open', ?)").run(seededAt).lastInsertRowid);
  const taskId = Number(db.prepare(
    "INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, ?, 1, 'incremental', 'running', ?, ?)",
  ).run(roundId, artistId, seededAt, seededAt).lastInsertRowid);
  const rescanId = Number(db.prepare(
    "INSERT INTO rescan_queue (artist_id, status, created_at, updated_at) VALUES (?, 'running', ?, ?)",
  ).run(artistId, seededAt, seededAt).lastInsertRowid);
  db.close();

  const delRes = await srv.request('DELETE', `/api/accounts/${accountId}`);
  assert.equal(delRes.status, 200, '解除账号绑定接口可用');
  assert.equal(fs.existsSync(absFile), true, '移除画师/账号只清记录，不删正式原图');
  assert.deepEqual(fs.readFileSync(absFile), Buffer.from('original-image-bytes'));

  await srv.restart();

  const recoveredDb = srv.openDb({ readOnly: true });
  const taskRow = recoveredDb.prepare('SELECT status, updated_at FROM crawl_task WHERE id = ?').get(taskId);
  assert.ok(['queued', 'done'].includes(taskRow.status), `启动恢复中断任务（实际 ${taskRow.status}）`);
  assert.ok(taskRow.updated_at > seededAt, '启动恢复应更新中断任务时间戳');
  const rescanRow = recoveredDb.prepare('SELECT status, updated_at FROM rescan_queue WHERE id = ?').get(rescanId);
  assert.ok(['queued', 'running', 'done'].includes(rescanRow.status), `启动恢复中断重扫（实际 ${rescanRow.status}）`);
  assert.ok(rescanRow.updated_at > seededAt, '启动恢复应更新中断重扫时间戳');

  const exitRes = await srv.request('POST', '/api/exit', {});
  assert.equal(exitRes.status, 200, '保留安全退出端点');
  assert.deepEqual(exitRes.body, { ok: true });
  const { code } = await srv.exited;
  assert.equal(code, 0);
});
