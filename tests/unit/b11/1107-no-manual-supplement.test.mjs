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

test('B11-seq1107 无单画师补源按钮/手动排队，保留自动补充与可用的历史全量重扫', async (t) => {
  const webText = webFiles().map((file) => fs.readFileSync(file, 'utf8')).join('\n');
  assert.equal(/u-supp-start|检查此画师的补充源|supplementCrawl/i.test(webText), false, '不得有单画师补源入口');
  const artistRow = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'artist-panel', 'ArtistRow.vue'), 'utf8');
  assert.match(artistRow, /其他来源/);
  assert.match(artistRow, /来源管理/);

  const shellRoutes = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'shell', 'routes.js'), 'utf8');
  assert.equal(/source[-_ ]?progress|source-progress/.test(shellRoutes), false, '不恢复独立来源进度页路由');
  const tabs = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'dashboard', 'labels.js'), 'utf8');
  assert.match(tabs, /TABS/);
  assert.equal(/data-testid=["'][^"']*source-progress/.test(tabs), false, '不恢复独立来源进度页面板');
  const sidebar = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'shell', 'NotificationSidebar.vue'), 'utf8');
  assert.match(sidebar, /NotificationUnit/);

  const srv = await startServer(t, { prefix: 'r275-b11-seq1107-' });

  for (const [method, routePath] of [
    ['POST', '/api/supplement'],
    ['POST', '/api/supplement-crawl'],
    ['POST', '/api/crawl/supplement'],
    ['POST', '/api/artists/7/supplement'],
    ['GET', '/api/u-supp-start'],
  ]) {
    const res = await srv.request(method, routePath, method === 'POST' ? {} : undefined);
    assert.equal(res.status, 404, `不得注册人工 supplement-crawl 路由：${method} ${routePath}`);
  }

  const now = Date.now();
  const seededAt = now - 60_000;
  const db = srv.openDb();
  db.prepare("INSERT INTO artist (id, source_names, status) VALUES (7, '{}', 'confirmed')").run();
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (7, 'ManagedArtist7', 'current', 'Y')").run();
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (7)').run();
  db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, first_full_done) VALUES (7, 'Y', 'm7', 'ManagedArtist7', 'active', 'manual', 1)",
  ).run();
  const candConfirmId = Number(db.prepare(
    "INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, status) VALUES (7, 'D', 'cand-c', 'CandC', 'pending')",
  ).run().lastInsertRowid);
  const candDenyId = Number(db.prepare(
    "INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, status) VALUES (7, 'D', 'cand-d', 'CandD', 'pending')",
  ).run().lastInsertRowid);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b11-1107', 'incremental', 'open', ?)").run(seededAt).lastInsertRowid);
  const taskId = Number(db.prepare(
    "INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, 7, 1, 'incremental', 'yielding', ?, ?)",
  ).run(roundId, seededAt, seededAt).lastInsertRowid);
  const interruptedRescanId = Number(db.prepare(
    "INSERT INTO rescan_queue (artist_id, status, created_at, updated_at) VALUES (7, 'running', ?, ?)",
  ).run(seededAt, seededAt).lastInsertRowid);
  db.close();

  // 待确认绑定候选须经人工 confirm/deny 端点确认或否认，不得自动确认。
  const confirmRes = await srv.request('POST', `/api/binding-candidates/${candConfirmId}/confirm`, {});
  assert.equal(confirmRes.status, 200, '保留人工确认绑定候选端点');
  const denyRes = await srv.request('POST', `/api/binding-candidates/${candDenyId}/deny`, {});
  assert.equal(denyRes.status, 200, '保留人工否认绑定候选端点');

  const queued = await srv.request('POST', '/api/crawl/rescan', { artistId: 7 });
  assert.equal(queued.status, 200, '用户可经 POST 入口触发历史全量重扫');
  assert.equal(queued.body.queued, true);
  assert.ok(Number.isInteger(queued.body.entryId));

  const checkDb = srv.openDb({ readOnly: true });
  const queuedRow = checkDb.prepare('SELECT status FROM rescan_queue WHERE id = ?').get(queued.body.entryId);
  assert.ok(queuedRow && ['queued', 'running', 'done'].includes(queuedRow.status), `重扫请求进入唯一队列（实际 ${queuedRow?.status}）`);

  const denied = await srv.request('POST', '/api/crawl/rescan', { artistId: 999 });
  assert.equal(denied.status, 400, '范围仍限已管理画师');

  const cancelled = await srv.request('POST', '/api/crawl/rescan/cancel', { entryId: queued.body.entryId });
  assert.equal(cancelled.status, 404, '历史重扫没有取消排队旁路');

  await srv.restart();

  const recoveredDb = srv.openDb({ readOnly: true });
  const taskRow = recoveredDb.prepare('SELECT status, updated_at FROM crawl_task WHERE id = ?').get(taskId);
  assert.ok(['queued', 'running', 'done'].includes(taskRow.status), `启动恢复中断任务（实际 ${taskRow.status}）`);
  assert.ok(taskRow.updated_at > seededAt, '启动恢复应更新中断任务时间戳');
  const rescanRow = recoveredDb.prepare('SELECT status, updated_at FROM rescan_queue WHERE id = ?').get(interruptedRescanId);
  assert.ok(['queued', 'running', 'done'].includes(rescanRow.status), `启动恢复中断重扫（实际 ${rescanRow.status}）`);
  assert.ok(rescanRow.updated_at > seededAt, '启动恢复应更新中断重扫时间戳');
});
