// SUP-01：取消勾选持久化后广播身份变更，已存在的相似轮仍能在后台完成并发布完成事件。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 30, g: 50, b: 70 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-sup01-' });

test('SUP-01 persisted deselection publishes a refresh while an existing similarity round completes', async (t) => {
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
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('bsup01', 'incremental', 'closed', ?, ?)").run(now, now + 1).lastInsertRowid);
  for (const pid of ['11', '12']) {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Z', ?, 'available', ?)").run(workId, pid, now);
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, 'Z', ?, NULL, ?)").run(workId, pid, now);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
  }
  db.close();

  const sse = await app.openSse();
  assert.equal((await app.request('POST', `/api/artists/${artistId}/selection`, { selected: true })).status, 200);
  await app.request('GET', '/api/waterfall');
  assert.equal((await app.request('POST', `/api/artists/${artistId}/selection`, { selected: false })).status, 200);
  await sse.waitEvent((e) => e.event === 'identity-changed', 3000);

  const dbSel = app.openDb({ readOnly: true });
  assert.equal(dbSel.prepare('SELECT 1 FROM artist_selection WHERE artist_id = ?').get(artistId), undefined);
  dbSel.close();

  const deadline = Date.now() + 8000;
  let round = null;
  while (Date.now() < deadline) {
    round = (await app.request('GET', `/api/waterfall/similarity/round?artistId=${artistId}`)).body;
    if (round?.status === 'completed') break;
    await new Promise((r) => setTimeout(r, 40));
  }
  assert.equal(round?.status, 'completed', '取消勾选后已开相似轮仍须完成');
  const completeEvt = await sse.waitEvent((e) => e.event === 'waterfall-changed' && e.data?.kind === 'similarity-complete' && e.data?.artistId === artistId, 3000);
  assert.equal(completeEvt.data.roundId, round.roundId);
  sse.close();
});
