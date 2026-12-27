// 588：缺失文件重下必须真实产生下载任务行，回执字段取自真实状态；
// 重复请求沿用既有任务；非缺失文件拒绝；force=true 另建新路径不改原文件。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-b06-588-' });

async function seedWorld(t, app) {
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/data/144510339.png') {
      // 挂起强重下原图传输以稳定断言入队瞬间原文件未被修改
      res.writeHead(503).end();
      return;
    }
    if (url.pathname.startsWith('/data/')) {
      res.writeHead(200, { 'content-type': 'image/png', 'content-length': PNG.length }).end(PNG);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403).end('[]');
        return;
      }
      const id = (url.searchParams.get('tags') ?? '').replace('id:', '') || '144510338';
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
        id: Number(id), md5: `md5-${id}`, file_url: `${mock.baseUrl}/data/${id}.png`,
        file_size: PNG.length, width: 1700, height: 770, tags: 'ArtistA',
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
  assert.equal(reg.body.passed, true);

  const hostTag = new URL(mock.baseUrl).host.replace(':', '_');
  const relMissing = `ArtistA/${hostTag} 144510338 ArtistA.png`;
  const relPresent = `ArtistA/${hostTag} 144510339 ArtistA.png`;
  const db = app.openDb();
  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const nameId = Number(db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'ArtistA', 'current', 'manual')").run(artistId).lastInsertRowid);
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ Z: nameId }), artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b588', 'incremental', 'closed', ?)").run(now).lastInsertRowid);

  for (const [workId, pid, rel, present] of [
    [144510338, '144510338', relMissing, 0],
    [144510339, '144510339', relPresent, 1],
  ]) {
    db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(workId, now);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Z', ?, 'available', ?)").run(workId, pid, now);
    const versionId = Number(db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, 'Z', ?, NULL, ?)").run(workId, pid, now).lastInsertRowid);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
    db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, ?, 1, ?)').run(artistId, rel, present, versionId);
  }
  db.close();

  const original = Buffer.from('original-588-force');
  const absPresent = path.join(app.libraryRoot, relPresent);
  fs.mkdirSync(path.dirname(absPresent), { recursive: true });
  fs.writeFileSync(absPresent, original);
  return { relMissing, relPresent, absPresent, original };
}

test('588 缺失文件重下、重复沿用、非缺失拒绝与 force 不覆盖原文件', async (t) => {
  const app = getApp();
  const { relMissing, relPresent, absPresent, original } = await seedWorld(t, app);

  const first = await app.request('POST', '/api/library/redownload', { relPath: relMissing });
  assert.equal(first.status, 200);
  let db = app.openDb({ readOnly: true });
  let tasks = db.prepare('SELECT * FROM download_task WHERE work_id = 144510338').all();
  db.close();
  assert.equal(tasks.length, 1, '调用后真实新增一条下载任务');
  assert.equal(first.body.taskId, tasks[0].id);
  assert.equal(first.body.noConfirmation, true);

  const second = await app.request('POST', '/api/library/redownload', { relPath: relMissing });
  assert.equal(second.status, 200);
  assert.equal(second.body.taskId, first.body.taskId);
  assert.equal(second.body.created, false);
  assert.equal(second.body.triggered, true);
  db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM download_task WHERE work_id = 144510338').get().n, 1);
  db.close();

  const notMissing = await app.request('POST', '/api/library/redownload', { relPath: relPresent });
  assert.equal(notMissing.status, 400);
  assert.equal(notMissing.body.error, 'file_not_missing');
  db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM download_task WHERE work_id = 144510339').get().n, 0);
  db.close();

  const forced = await app.request('POST', '/api/library/redownload', { relPath: relPresent, force: true });
  assert.equal(forced.status, 200);
  assert.equal(forced.body.created, true);
  assert.equal(typeof forced.body.taskId, 'number');
  db = app.openDb({ readOnly: true });
  tasks = db.prepare('SELECT * FROM download_task WHERE work_id = 144510339').all();
  db.close();
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].target_rel_path, relPresent);
  assert.deepEqual(fs.readFileSync(absPresent), original);
});
