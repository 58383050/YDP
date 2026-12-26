import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const SLEEP_PREVENTION = /SetThreadExecutionState|powercfg|powerSaveBlocker|preventSleep|keepAwake|powerManagement/i;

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

test('B11-seq40 下载期间不阻止闲置睡眠且保留启动恢复链与显式退出', async (t) => {
  for (const file of webFiles()) {
    const lines = stripComments(fs.readFileSync(file, 'utf8')).split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      assert.equal(SLEEP_PREVENTION.test(lines[i]), false, `${path.relative(REPO_ROOT, file)}:${i + 1} 不得请求阻止睡眠`);
    }
  }

  const srv = await startServer(t, { prefix: 'r275-b11-seq40-' });

  const panel = await srv.request('GET', '/api/download/panel');
  assert.equal(panel.status, 200, '下载域运行面板可读');
  assert.equal(SLEEP_PREVENTION.test(JSON.stringify(panel.body)), false, '下载面板不得包含阻止睡眠字段');

  for (const [method, routePath] of [
    ['POST', '/api/download/prevent-sleep'],
    ['POST', '/api/power/keep-awake'],
    ['POST', '/api/system/prevent-sleep'],
    ['GET', '/api/power/state'],
  ]) {
    const res = await srv.request(method, routePath, method === 'POST' ? {} : undefined);
    assert.equal(res.status, 404, `不得注册阻止睡眠端点：${method} ${routePath}`);
  }

  const now = Date.now();
  const seededAt = now - 60_000;
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b11-seq40', 'incremental', 'open', ?)").run(seededAt).lastInsertRowid);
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
  assert.ok(['queued', 'done'].includes(taskRow.status), `保留启动恢复：中断任务应回到 queued 或完成（实际 ${taskRow.status}）`);
  assert.ok(taskRow.updated_at > seededAt, '启动恢复应更新中断任务时间戳');
  const rescanRow = recoveredDb.prepare('SELECT status, updated_at FROM rescan_queue WHERE id = ?').get(rescanId);
  assert.ok(['queued', 'running', 'done'].includes(rescanRow.status), `保留启动恢复：中断重扫应恢复执行（实际 ${rescanRow.status}）`);
  assert.ok(rescanRow.updated_at > seededAt, '启动恢复应更新中断重扫时间戳');

  const exitRes = await srv.request('POST', '/api/exit', {});
  assert.equal(exitRes.status, 200, '任务完成不自动睡眠：退出仍是显式端点');
  assert.deepEqual(exitRes.body, { ok: true });
  const { code } = await srv.exited;
  assert.equal(code, 0);
});
