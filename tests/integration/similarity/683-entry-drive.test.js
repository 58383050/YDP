// GM-300/303：进页即真实启动（不只是预热）。真实 GET /api/waterfall 请求驱动开轮并推进到完成。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { assertSingleCompletedPair } from '../../helpers/completed-pairs.mjs';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 20, g: 40, b: 60 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-683-drive-' });

test('683 进页驱动：真实 GET /api/waterfall 请求即开轮并推进到完成', async (t) => {
  const app = getApp();
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname.startsWith('/img/')) {
      res.writeHead(200, { 'content-type': 'image/png', 'content-length': PNG.length }).end(PNG);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403).end('[]');
        return;
      }
      const id = (url.searchParams.get('tags') ?? '').replace('id:', '') || '1';
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
        id: Number(id), md5: `md5-${id}`,
        preview_url: `${mock.baseUrl}/img/${id}.png`,
        sample_url: `${mock.baseUrl}/img/${id}.png`,
        file_url: `${mock.baseUrl}/img/${id}.png`,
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
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b683', 'incremental', 'closed', ?, ?)").run(now, now + 1).lastInsertRowid);
  const workIds = [];
  for (const pid of ['1', '2']) {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
    workIds.push(workId);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Z', ?, 'available', ?)").run(workId, pid, now);
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, 'Z', ?, NULL, ?)").run(workId, pid, now);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
  }
  db.close();

  const wf = await app.request('GET', '/api/waterfall');
  assert.equal(wf.status, 200);

  const deadline = Date.now() + 8000;
  let round = null;
  while (Date.now() < deadline) {
    round = (await app.request('GET', `/api/waterfall/similarity/round?artistId=${artistId}`)).body;
    if (round?.status === 'completed') break;
    await new Promise((r) => setTimeout(r, 40));
  }
  assert.equal(round?.status, 'completed', '进页必须真实推进到完成，不只预热');
  assert.equal(round.completedSeq, 1);
  const dbCheck = app.openDb({ readOnly: true });
  assertSingleCompletedPair(dbCheck, artistId, workIds);
  dbCheck.close();
});
