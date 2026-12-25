// 723：重复点击同一图片的 HTTP 请求沿用既有任务（200），不新建任务行；不同页各自建任务。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-723-dup-' });

async function seedMultiPageCard(t, app, { workId, pid }) {
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/data/1.png') {
      res.writeHead(200, { 'content-type': 'image/png', 'content-length': PNG.length }).end(PNG);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403).end('[]');
        return;
      }
      const isLookup = url.searchParams.get('tags')?.startsWith('id:');
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
        id: Number(pid), ...(isLookup ? {} : { md5: `md5-${pid}` }), file_url: `${mock.baseUrl}/data/1.png`,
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

  const db = app.openDb();
  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const nameId = Number(db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'ArtistA', 'current', 'manual')").run(artistId).lastInsertRowid);
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ Z: nameId }), artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b723', 'incremental', 'closed', ?)").run(now).lastInsertRowid);
  db.prepare('INSERT OR REPLACE INTO work (id, created_at) VALUES (?, ?)').run(workId, now);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at, image_count) VALUES (?, 'Z', ?, 'available', ?, 2)").run(workId, String(pid), now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, page_basis, created_at) VALUES (?, 'Z', ?, 'p0', 'pages_response', ?), (?, 'Z', ?, 'p1', 'pages_response', ?)").run(workId, String(pid), now, workId, String(pid), now);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
  db.close();
}

test('723 重复 POST 返回同一任务且只落一行，不同页各自建任务', async (t) => {
  const app = getApp();
  await seedMultiPageCard(t, app, { workId: 144510338, pid: '144510338' });

  const first = await app.request('POST', '/api/download/request', { workId: 144510338, pageKey: 'p0' });
  assert.equal(first.status, 200);
  assert.equal(first.body.created, true);

  const again = await app.request('POST', '/api/download/request', { workId: 144510338, pageKey: 'p0' });
  assert.equal(again.status, 200, '重复点击不是错误');
  assert.equal(again.body.created, false);
  assert.equal(again.body.task.id, first.body.task.id);

  let db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM download_task WHERE work_id = 144510338').get().n, 1);
  db.close();

  const page1 = await app.request('POST', '/api/download/request', { workId: 144510338, pageKey: 'p1' });
  assert.equal(page1.status, 200);
  assert.equal(page1.body.created, true);
  assert.equal(page1.body.task.page_index, 1);
  db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM download_task WHERE work_id = 144510338').get().n, 2);
  db.close();
});
