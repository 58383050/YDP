// 712：HTTP 面不提供批量下载，单张请求端点仍可用，且无手动暂停入口。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-712-batch-' });

async function seedZCard(t, app, { workId, pid, artistName = 'ArtistA' }) {
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/data/1.png') {
      res.writeHead(200, { 'content-type': 'image/png' }).end(PNG);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403).end('[]');
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
        id: Number(pid), md5: `md5-${pid}`, file_url: `${mock.baseUrl}/data/1.png`,
        file_size: PNG.length, width: 1700, height: 770, tags: artistName,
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
  const db = app.openDb();
  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const nameId = Number(db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(artistId, artistName).lastInsertRowid);
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ Z: nameId }), artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'incremental', 'closed', ?)").run(`b712-${workId}`, now).lastInsertRowid);
  db.prepare('INSERT OR REPLACE INTO work (id, created_at) VALUES (?, ?)').run(workId, now);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Z', ?, 'available', ?)").run(workId, String(pid), now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, 'Z', ?, NULL, ?)").run(workId, String(pid), now);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
  db.close();
}

test('712 POST 批量请求返回 400 且不落任务，单张点击建立任务，无暂停入口', async (t) => {
  const app = getApp();
  await seedZCard(t, app, { workId: 144510338, pid: '144510338' });

  const batch = await app.request('POST', '/api/download/request', {
    items: [{ workId: 1 }, { workId: 2 }],
  });
  assert.equal(batch.status, 400);
  assert.equal(batch.body.error, 'batch_not_supported');
  let db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM download_task').get().n, 0);
  db.close();

  const single = await app.request('POST', '/api/download/request', { workId: 144510338, pageKey: null });
  assert.equal(single.status, 200);
  assert.equal(single.body.created, true);
  db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM download_task WHERE work_id = 144510338').get().n, 1);
  db.close();

  const pause = await app.request('POST', '/api/download/pause');
  assert.equal(pause.status, 404, '无手动暂停入口');
});
