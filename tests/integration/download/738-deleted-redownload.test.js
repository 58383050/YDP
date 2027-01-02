// 738：软件外删除后保留记录与历史并显示已删除；主动重下成功后恢复已下载；
// 不重排、不自动补回、无软件内删除/恢复入口。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';

const REAL_PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 8, g: 8, b: 8 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-b06-738-' });

async function waitUntil(fn, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}

async function seedWorld(t, app) {
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname.startsWith('/img/')) {
      res.writeHead(200, { 'content-type': 'image/png', 'content-length': REAL_PNG.length }).end(REAL_PNG);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403).end('[]');
        return;
      }
      const id = (url.searchParams.get('tags') ?? '').replace('id:', '') || '8001';
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
        id: Number(id), md5: `md5-${id}`, file_url: `${mock.baseUrl}/img/${id}.png`,
        file_size: REAL_PNG.length, width: 1700, height: 770, tags: 'ArtistA',
      }]));
      return;
    }
    if (url.pathname === '/tag.json' || url.pathname === '/artist.json') {
      res.writeHead(200, { 'content-type': 'application/json' }).end('[]');
      return;
    }
    res.writeHead(404).end();
  });

  const reg = await app.request('POST', '/api/sources/instances', { source: 'Z', origin: mock.baseUrl });
  const registration = JSON.stringify({ status: reg.status, ...reg.body });
  assert.equal(reg.status, 200, registration);
  assert.equal(reg.body.passed, true, registration);
  assert.equal(reg.body.adapter?.state, 'active', registration);

  const db = app.openDb();
  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const nameId = Number(db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'ArtistA', 'current', 'manual')").run(artistId).lastInsertRowid);
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ Z: nameId }), artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)').run(artistId, 'ArtistA');
  fs.mkdirSync(path.join(app.libraryRoot, 'ArtistA'), { recursive: true });
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b738', 'incremental', 'closed', ?)").run(now).lastInsertRowid);

  for (const [workId, pid, postedAt] of [[8001, '8001', 500], [8002, '8002', 600]]) {
    db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(workId, now);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Z', ?, 'available', ?)").run(workId, pid, postedAt);
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, 'Z', ?, NULL, ?)").run(workId, pid, now);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
  }
  db.close();
  return { artistId };
}

test('738 外部删除→已删除；不自动补回；主动重下→已下载且历史保留；无软件内删除/恢复入口', async (t) => {
  const app = getApp();
  const { artistId } = await seedWorld(t, app);

  const first = await app.request('POST', '/api/download/request', { workId: 8001, pageKey: null });
  assert.equal(first.status, 200);
  assert.equal(first.body.created, true, JSON.stringify(first.body));
  const relPath = first.body.task.target_rel_path;
  const abs = path.join(app.libraryRoot, relPath);
  assert.ok(await waitUntil(() => {
    const db = app.openDb({ readOnly: true });
    const row = db.prepare('SELECT status FROM download_task WHERE id = ?').get(first.body.task.id);
    db.close();
    return row?.status === 'completed';
  }), '首次下载完成');

  const history1 = (await app.request('GET', '/api/download/history')).body.items;
  assert.equal(history1.length, 1, '重下前已有下载历史');
  assert.equal(fs.existsSync(abs), true);

  const wfKeys = async () => (await app.request('GET', `/api/waterfall?artistId=${artistId}`)).body.items.map((c) => `${c.workId}#${c.pageKey ?? ''}`);
  const orderBefore = await wfKeys();

  // 软件外删除 + 核实
  fs.rmSync(abs);
  const rescan = await app.request('POST', '/api/library/rescan');
  assert.equal(rescan.status, 200);

  let db = app.openDb({ readOnly: true });
  const deleted = db.prepare('SELECT * FROM local_file WHERE artist_id = ? AND rel_path = ?').get(artistId, relPath);
  const tasksBefore = db.prepare('SELECT COUNT(*) AS n FROM download_task').get().n;
  db.close();
  assert.equal(deleted.present, 0, '核实后标记缺失');
  assert.equal(deleted.owned, 1, '作品记录与下载历史保留');

  const stateDeleted = (await app.request('POST', '/api/waterfall/download-states', {
    cards: [{ workId: 8001, pageKey: null }],
  })).body;
  const deletedBadge = statusBadge({ downloadState: stateDeleted.states?.[0]?.downloadState ?? 'deleted' });
  assert.deepEqual(deletedBadge, { label: '图片已删除', kind: 'deleted' });
  assert.deepEqual(await wfKeys(), orderBefore, '状态变化不触发瀑布流重排/重筛');

  // 缺失不自动补回
  await new Promise((r) => setTimeout(r, 150));
  db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM download_task').get().n, tasksBefore);
  db.close();
  assert.equal(fs.existsSync(abs), false);

  // 主动重下恢复
  const redownload = await app.request('POST', '/api/download/request', { workId: 8001, pageKey: null });
  assert.equal(redownload.status, 200);
  assert.equal(redownload.body.created, true);
  assert.ok(await waitUntil(() => {
    const d = app.openDb({ readOnly: true });
    const row = d.prepare('SELECT status FROM download_task WHERE id = ?').get(redownload.body.task.id);
    d.close();
    return row?.status === 'completed';
  }), '主动重下完成');

  db = app.openDb({ readOnly: true });
  const restored = db.prepare('SELECT * FROM local_file WHERE artist_id = ? AND rel_path = ?').get(artistId, relPath);
  db.close();
  assert.equal(restored.present, 1);
  assert.equal(restored.owned, 1);
  assert.equal(fs.existsSync(abs), true);
  const history2 = (await app.request('GET', '/api/download/history')).body.items;
  assert.equal(history2.length, 2, '既有下载历史保留');
  assert.deepEqual(await wfKeys(), orderBefore, '恢复后也不重排');

  // 负向：无软件内删除/恢复 HTTP 入口
  for (const [m, p] of [
    ['DELETE', '/api/library/file'],
    ['DELETE', '/api/library/files/1'],
    ['POST', '/api/download/delete'],
    ['POST', '/api/download/restore'],
    ['DELETE', '/api/download/1'],
  ]) {
    const r = await app.request(m, p);
    assert.equal(r.status, 404, `不得存在软件内删除/恢复入口: ${m} ${p}`);
  }
});
