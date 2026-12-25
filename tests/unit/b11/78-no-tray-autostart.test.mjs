import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const FORBIDDEN = /Tray|tray|autoLaunch|autostart|shell:startup|setLoginItemSettings|CurrentVersion\\Run/;

function webFiles(dir = path.join(REPO_ROOT, 'src', 'web')) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...webFiles(full));
    else if (/\.(js|mjs|vue)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

test('B11-seq78 无托盘/自启且退出不绑标签关闭', async (t) => {
  for (const file of webFiles()) {
    const lines = stripComments(fs.readFileSync(file, 'utf8')).split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      assert.equal(FORBIDDEN.test(lines[i]), false, `${path.relative(REPO_ROOT, file)}:${i + 1} 不得含托盘/自启符号`);
    }
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  assert.equal('electron' in deps, false, '无 electron 托盘依赖');

  const exitFlow = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'shell', 'exit-flow.js'), 'utf8');
  assert.equal(/fetch\('\/api\/exit',\s*\{\s*method:\s*'POST'/.test(exitFlow), true, '保留显式退出流程');
  assert.equal(/beforeunload|unload/.test(exitFlow), false, '退出流程不挂标签关闭事件');

  const srv = await startServer(t, { prefix: 'r275-b11-seq78-' });

  for (const [method, routePath] of [
    ['GET', '/api/tray'],
    ['POST', '/api/tray'],
    ['POST', '/api/autostart'],
    ['POST', '/api/auto-launch'],
    ['POST', '/api/startup/enable'],
  ]) {
    const res = await srv.request(method, routePath, method === 'POST' ? {} : undefined);
    assert.equal(res.status, 404, `不得注册托盘/自启端点：${method} ${routePath}`);
  }

  const now = Date.now();
  const seededAt = now - 60_000;
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b11-seq78', 'incremental', 'open', ?)").run(seededAt).lastInsertRowid);
  const taskId = Number(db.prepare(
    "INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, ?, 1, 'incremental', 'yielding', ?, ?)",
  ).run(roundId, artistId, seededAt, seededAt).lastInsertRowid);
  const rescanId = Number(db.prepare(
    "INSERT INTO rescan_queue (artist_id, status, created_at, updated_at) VALUES (?, 'running', ?, ?)",
  ).run(artistId, seededAt, seededAt).lastInsertRowid);
  db.close();

  await srv.restart();

  const recoveredDb = srv.openDb({ readOnly: true });
  const taskRow = recoveredDb.prepare('SELECT status, updated_at FROM crawl_task WHERE id = ?').get(taskId);
  assert.ok(['queued', 'done'].includes(taskRow.status), `保留后台任务恢复（实际 ${taskRow.status}）`);
  assert.ok(taskRow.updated_at > seededAt, '后台任务恢复应更新时间戳');
  const rescanRow = recoveredDb.prepare('SELECT status, updated_at FROM rescan_queue WHERE id = ?').get(rescanId);
  assert.ok(['queued', 'running', 'done'].includes(rescanRow.status), `保留重扫队列恢复（实际 ${rescanRow.status}）`);
  assert.ok(rescanRow.updated_at > seededAt, '重扫队列恢复应更新时间戳');

  const exitRes = await srv.request('POST', '/api/exit', {});
  assert.equal(exitRes.status, 200, '保留安全退出端点');
  assert.deepEqual(exitRes.body, { ok: true });
  const { code } = await srv.exited;
  assert.equal(code, 0);
});
