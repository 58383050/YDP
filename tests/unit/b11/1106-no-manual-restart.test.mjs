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

test('B11-seq1106 无手动重启瀑布流入口，保留安全退出与受控自愈', async (t) => {
  const topbar = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'shell', 'topbar-model.js'), 'utf8');
  assert.deepEqual(
    [...topbar.matchAll(/\{\s*id:\s*'([^']+)'/g)].map((m) => m[1]),
    ['misc-search', 'artists', 'downloads', 's04', 'theme', 'fullscreen', 'settings', 'exit'],
    '右侧快捷区不得加入重启入口',
  );
  assert.match(topbar, /id: 'exit'/);
  assert.match(topbar, /id: 'artists'.*testid: 'panel-toggle'/);
  assert.match(fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'shell', 'TopBar.vue'), 'utf8'), /action === 'artists'\) togglePanel\(\)/);

  const webText = webFiles().map((file) => fs.readFileSync(file, 'utf8')).join('\n');
  assert.equal(/data-testid=["'][^"']*restart/i.test(webText), false, '不得有重启按钮 testid');
  assert.equal(/restartCurrent|重启当前瀑布流/.test(webText), false, '不得有重启当前瀑布流文案');

  const exitFlow = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'shell', 'exit-flow.js'), 'utf8');
  assert.match(exitFlow, /fetch\('\/api\/exit'/);
  assert.equal(/beforeunload|addEventListener\(['"]unload/.test(exitFlow), false, '用户主动退出不得自动拉起');

  const srv = await startServer(t, { prefix: 'r275-b11-seq1106-' });

  for (const [method, routePath] of [
    ['POST', '/api/restart'],
    ['POST', '/api/reboot'],
    ['POST', '/api/waterfall/restart'],
    ['POST', '/api/stream/restart'],
    ['GET', '/api/restart'],
  ]) {
    const res = await srv.request(method, routePath, method === 'POST' ? {} : undefined);
    assert.equal(res.status, 404, `不得注册重启瀑布流路由：${method} ${routePath}`);
  }

  const staleRefresh = await srv.request('POST', '/api/waterfall/refresh', { viewId: 'missing-view' });
  assert.equal(staleRefresh.status, 409, '保留刷新视图端点，对缺失视图返回 409 stale_view');
  assert.equal(staleRefresh.body?.error, 'stale_view');

  const now = Date.now();
  const seededAt = now - 60_000;
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b11-1106', 'incremental', 'open', ?)").run(seededAt).lastInsertRowid);
  const taskId = Number(db.prepare(
    "INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, ?, 1, 'incremental', 'running', ?, ?)",
  ).run(roundId, artistId, seededAt, seededAt).lastInsertRowid);
  const rescanId = Number(db.prepare(
    "INSERT INTO rescan_queue (artist_id, status, created_at, updated_at) VALUES (?, 'running', ?, ?)",
  ).run(artistId, seededAt, seededAt).lastInsertRowid);
  db.close();

  await srv.restart();

  const recoveredDb = srv.openDb({ readOnly: true });
  const taskRow = recoveredDb.prepare('SELECT status, updated_at FROM crawl_task WHERE id = ?').get(taskId);
  assert.ok(['queued', 'done'].includes(taskRow.status), `启动受控自愈：中断任务回到 queued 或已完成（实际 ${taskRow.status}）`);
  assert.ok(taskRow.updated_at > seededAt, '启动受控自愈应更新任务时间戳');
  const rescanRow = recoveredDb.prepare('SELECT status, updated_at FROM rescan_queue WHERE id = ?').get(rescanId);
  assert.ok(['queued', 'running', 'done'].includes(rescanRow.status), `启动受控自愈：中断重扫恢复执行（实际 ${rescanRow.status}）`);
  assert.ok(rescanRow.updated_at > seededAt, '启动受控自愈应更新重扫时间戳');

  const exitRes = await srv.request('POST', '/api/exit', {});
  assert.equal(exitRes.status, 200, '保留安全退出端点');
  assert.deepEqual(exitRes.body, { ok: true });
  const { code } = await srv.exited;
  assert.equal(code, 0);
});
