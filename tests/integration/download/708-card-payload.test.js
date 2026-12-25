// 708/717/738：HTTP 请求面接受前端卡片载荷 {workId,pageKey,tier,angle}，
// 服务端自行解析 url／ext／targetRelPath；命名以平台身份（sourcePid）为准，拒绝客户端伪造 URL。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-708-card-' });

async function seedWorld(t, app) {
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/data/900.jpg' || url.pathname === '/data/555.png') {
      res.writeHead(200, { 'content-type': 'image/png', 'content-length': PNG.length }).end(PNG);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403).end('[]');
        return;
      }
      const id = (url.searchParams.get('tags') ?? '').replace('id:', '') || '900';
      const ext = id === '555' ? 'png' : 'jpg';
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
        id: Number(id), md5: `md5-${id}`, file_url: `${mock.baseUrl}/data/${id}.${ext}`,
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
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b708', 'incremental', 'closed', ?)").run(now).lastInsertRowid);

  // 单页卡：内部 workId 144510338 → sourcePid 900
  db.prepare('INSERT INTO work (id, created_at) VALUES (144510338, ?)').run(now);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (144510338, 'Z', '900', 'available', ?)").run(now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (144510338, 'Z', '900', NULL, ?)").run(now);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', 144510338, ?, 'released', ?, 'settled', ?)").run(roundId, artistId, now, now);

  // 多页卡：内部 workId 222 → sourcePid 555，p0/p1/p2
  db.prepare('INSERT INTO work (id, created_at) VALUES (222, ?)').run(now);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at, image_count) VALUES (222, 'Z', '555', 'available', ?, 3)").run(now);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, page_basis, created_at) VALUES (222, 'Z', '555', 'p0', 'pages_response', ?), (222, 'Z', '555', 'p1', 'pages_response', ?), (222, 'Z', '555', 'p2', 'pages_response', ?)").run(now, now, now);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', 222, ?, 'released', ?, 'settled', ?)").run(roundId, artistId, now, now);
  db.close();
  return { mock };
}

test('708 卡片载荷直建任务，命名取 sourcePid；按 pageKey 定页；无效与伪造 URL 拒绝', async (t) => {
  const app = getApp();
  await seedWorld(t, app);

  const singleRes = await app.request('POST', '/api/download/request', {
    workId: 144510338, pageKey: null, tier: 'hd', angle: 0,
  });
  assert.equal(singleRes.status, 200);
  assert.equal(singleRes.body.created, true);
  assert.equal(singleRes.body.task.work_id, 144510338);
  assert.equal(singleRes.body.task.page_index, 0);
  assert.match(singleRes.body.task.target_rel_path, /\b900\b/);
  assert.equal(singleRes.body.task.target_rel_path.includes('144510338'), false, '命名取 sourcePid 而非内部 workId');

  const pagedRes = await app.request('POST', '/api/download/request', {
    workId: 222, pageKey: 'p2', tier: 'sd', angle: 90,
  });
  assert.equal(pagedRes.status, 200);
  assert.equal(pagedRes.body.created, true);
  assert.equal(pagedRes.body.task.page_index, 2);
  assert.equal(pagedRes.body.task.ext, 'png');
  assert.match(pagedRes.body.task.target_rel_path, /\b555\b/);

  const missing = await app.request('POST', '/api/download/request', {
    workId: 999, pageKey: null, tier: 'hd', angle: 0,
  });
  assert.equal(missing.status, 400);
  assert.equal(missing.body.error, 'card_source_unavailable');

  const forged = await app.request('POST', '/api/download/request', {
    workId: 123456,
    pageKey: 'p0',
    url: 'https://yande.re/original/123456.jpg',
    ext: 'jpg',
    targetRelPath: 'ArtistA/yande.re 123456.jpg',
  });
  assert.equal(forged.status, 400);
  assert.equal(forged.body.error, 'card_source_unavailable');
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM download_task WHERE work_id IN (999, 123456)').get().n, 0);
  db.close();
});
