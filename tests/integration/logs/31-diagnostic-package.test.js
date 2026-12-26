// seq 31 (G-CAND-36=A): 仅用户主动生成的脱敏诊断包——后台错误日志、请求诊断与相关任务状态；
// 剔除凭据与敏感路径；不自动生成、不上传（进程/HTTP 黑盒契约测试）。
import test, { before, after } from 'node:test';
import { waitForStartupRound } from '../../helpers/startup-round.mjs';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after);

test('B08-31 诊断包含错误日志、请求诊断与相关任务状态，且凭据与本机绝对路径 0 命中', async (t) => {
  const srv = getServer();
  await waitForStartupRound(t, srv);
  const db = srv.openDb();
  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, '画师甲', 'current', 'manual')").run(artistId);

  // 通过真实日志写入口 POST /api/logs/ui 写入含凭据与敏感路径的错误日志。
  const postRes = await srv.request('POST', '/api/logs/ui', {
    entries: [{
      kind: 'error',
      message: "ENOENT open 'C:\\Users\\SECRETUSER\\pics\\a.jpg' token=SECRETTOKEN Cookie: sid=SECRETCOOKIE",
      location: {
        password: 'SECRETPASS',
        share: '\\\\SECRETHOST\\share\\x',
        home: '/home/SECRETHOME/data',
        slash: 'D:/SECRETDIR/lib',
        url: 'https://example.invalid/home/artwork/1',
      },
      at: now,
    }],
  });
  assert.equal(postRes.status, 200);

  // 写入端口诊断日志与带敏感 progress_json 的任务状态。
  db.prepare('INSERT INTO log_entry (ts, category, level, message, detail_json) VALUES (?, ?, ?, ?, ?)')
    .run(now, 'port', 'error', '请求诊断：端口 7913 超时', null);

  // 写入带敏感 progress_json 的任务状态。
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b-diag-1', 'incremental', 'running', ?)")
      .run(now - 5000).lastInsertRowid,
  );
  const taskId = Number(
    db.prepare(
      `INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, progress_json, fail_count, created_at, updated_at)
       VALUES (?, ?, 1, 'incremental', 'failed_retryable', ?, 1, ?, ?)`,
    ).run(roundId, artistId, JSON.stringify({ at: 'E:\\SECRETPROGRESS\\x', token: 'SECRETPT' }), now - 4000, now - 1000).lastInsertRowid,
  );
  db.close();

  // 启动阶段未自动导出（无提前写入的诊断包导出审计记录）。
  const beforeExport = await srv.request('GET', '/api/logs');
  assert.equal(beforeExport.status, 200);
  assert.equal(beforeExport.body.some((row) => row.message === '诊断包导出'), false, '不得自动导出诊断包');

  // 仅经用户主动调用 POST /api/logs/export 导出脱敏诊断包；不支持 GET 导出或自动上传端点。
  assert.equal((await srv.request('GET', '/api/logs/export')).status, 404);
  assert.equal((await srv.request('POST', '/api/logs/upload')).status, 404);

  const res = await srv.request('POST', '/api/logs/export');
  assert.equal(res.status, 200);
  const pkg = res.body;

  assert.equal(pkg.entries.some((row) => row.message.includes('端口 7913 超时')), true);
  assert.deepEqual(
    pkg.taskStatus.filter((row) => row.id === taskId).map((row) => [row.id, row.status, row.failCount]),
    [[taskId, 'failed_retryable', 1]],
  );

  const text = JSON.stringify(pkg);
  assert.equal(/SECRET/.test(text), false, `敏感凭据/路径 0 命中：${text}`);
  assert.equal(text.includes('ENOENT open'), true, '错误说明保留');
  assert.equal(text.includes('https://example.invalid/home/artwork/1'), true, 'URL 路径保留');
});
