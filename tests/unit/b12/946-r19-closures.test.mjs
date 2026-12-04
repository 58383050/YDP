// B12 M3 r19：闭合二审第七轮 F-01…F-06（946、832）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createLibraryWithScanner } from '../../integration/library/_library-with-scanner.js';
import { createStartupArtistRenameWiring } from '../../../src/server/wiring/startup-artist-rename.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { resolveWorkArtist } from '../../../src/server/identity/work-artist.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { listenFree } from '../../integration/_listen.js';

const PIXIV_MISSING = 'User has left pixiv or the user ID does not exist.';

function granted(port) {
  return { hasEligible: true, wait: Promise.resolve({ port, release() {} }), cancel: () => false };
}

function json(res, body, status = 200, headers = {}) {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

async function startProxy() {
  const server = http.createServer((req, res) => {
    const target = new URL(req.url);
    const upstream = http.request({
      hostname: target.hostname,
      port: target.port,
      path: `${target.pathname}${target.search}`,
      method: req.method,
      headers: req.headers,
    }, (reply) => {
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    });
    upstream.on('error', () => res.destroy());
    req.pipe(upstream);
  });
  server.on('connect', (req, socket, head) => {
    const [host, port] = req.url.split(':');
    const upstream = net.connect(Number(port), host, () => {
      socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (head.length) upstream.write(head);
      upstream.pipe(socket).pipe(upstream);
    });
    upstream.on('error', () => socket.destroy());
    socket.on('error', () => upstream.destroy());
  });
  return { server, port: await listenFree(server) };
}

async function setup(t, handler, files) {
  const server = http.createServer(handler);
  const port = await listenFree(server);
  const proxy = await startProxy();
  const origin = `http://127.0.0.1:${port}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-r19-'));
  const libraryRoot = path.join(dir, 'library');
  for (const file of files) {
    const target = path.join(libraryRoot, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, file);
  }
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  for (const source of ['P', 'Y', 'D']) {
    db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?').run(origin, source);
  }
  const identityRepo = createIdentityRepository(db);
  const attributionRepo = createAttributionRepository(db);
  const library = createLibraryWithScanner({ db, identityRepo, config: { libraryRoot }, schedule: () => {} });
  await library.scanner.scan();
  t.after(() => {
    server.closeAllConnections();
    server.close();
    proxy.server.closeAllConnections();
    proxy.server.close();
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const id = (folder) => library.repo.listFolders().find((row) => row.rel_path === folder).artist_id;
  return { db, identityRepo, attributionRepo, library, libraryRoot, origin, proxyPort: proxy.port, id };
}

function bind(ctx, artistId, source, name, uids = []) {
  ctx.identityRepo.setSourceName(artistId, source.toLowerCase(), name);
  for (const uid of uids) ctx.identityRepo.addAccount({ artistId, platform: source, accountUid: uid });
}

function control(ctx, source, name, uids = []) {
  const artistId = ctx.identityRepo.createArtist();
  bind(ctx, artistId, source, name, uids);
  return artistId;
}

function work(ctx, { owner, pid, yid = null, sources = [], versions = [] }) {
  const workId = Number(ctx.db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  for (const [source, sourcePid] of sources) {
    ctx.db.prepare('INSERT INTO work_source (work_id, source, source_pid) VALUES (?, ?, ?)')
      .run(workId, source, sourcePid);
  }
  for (const [source, sourcePid, uid] of versions) {
    ctx.db.prepare('INSERT INTO work_version (work_id, source, source_pid, source_work_id, created_at) VALUES (?, ?, ?, ?, 1)')
      .run(workId, source, sourcePid, uid);
  }
  ctx.db.prepare('INSERT INTO work_attribution (pid, main_artist_id, yid) VALUES (?, ?, ?)')
    .run(pid, owner, yid);
}

function job(ctx, events = []) {
  return createStartupArtistRenameWiring({
    db: ctx.db,
    identityRepo: ctx.identityRepo,
    attributionRepo: ctx.attributionRepo,
    library: ctx.library,
    clientFor: createPlatformClientFactory(ctx.db),
    pool: { existencePorts: () => [ctx.proxyPort], acquire: () => granted(ctx.proxyPort) },
    publishPanel: (detail) => events.push(detail),
    logger: () => {},
  });
}

function rows(ctx) {
  return ctx.db.prepare('SELECT source, source_pid, status FROM work_source ORDER BY source, source_pid')
    .all().map((row) => [row.source, row.source_pid, row.status]);
}

test('946 r19 F-01 D2 同名端点换成别的名字不得采信，Y 行不置位', async (t) => {
  const ctx = await setup(t, (req, res) => {
    const u = new URL(req.url, 'http://audit.invalid');
    if (u.pathname === '/post.json' && u.searchParams.get('api_version') === '2') {
      return json(res, { tags: { BoundY: 'artist' } });
    }
    if (u.pathname === '/artist.json' && u.searchParams.get('name') === 'BoundY') {
      res.writeHead(302, { location: '/artist.json?name=DifferentArtist' });
      return res.end();
    }
    return json(res, u.searchParams.get('name') === 'ControlY' ? [{ id: 9, name: 'ControlY' }] : []);
  }, ['Old/yande.re 201 sample.jpg']);
  const artistId = ctx.id('Old');
  bind(ctx, artistId, 'Y', 'BoundY');
  control(ctx, 'Y', 'ControlY');
  work(ctx, { owner: artistId, pid: 301, yid: '201', sources: [['P', '301'], ['Y', '201']] });

  const result = await job(ctx).run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_uncertain']);
  assert.deepEqual(rows(ctx), [['P', '301', 'available'], ['Y', '201', 'available']]);
  assert.equal(ctx.identityRepo.currentName(artistId), 'Old');
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot), ['Old']);
});

test('946 r19 F-01 D3 full=1 被换成 mode=other 不得采信，P 行不置位', async (t) => {
  const events = [];
  const ctx = await setup(t, (req, res) => {
    const u = new URL(req.url, 'http://audit.invalid');
    if (u.pathname === '/ajax/illust/101') {
      return json(res, { error: false, body: { id: 101, userId: 88, userName: 'UNVERIFIED' } });
    }
    if (u.pathname === '/ajax/user/88' && u.searchParams.get('full') === '1') {
      res.writeHead(302, { location: '/ajax/user/88?mode=other' });
      return res.end();
    }
    if (u.pathname === '/ajax/user/88') {
      return json(res, { error: false, body: { userId: 88, name: 'MisleadingName' } });
    }
    return json(res, { error: false, body: { userId: 99, name: 'ControlP' } });
  }, ['Old/101 p0 Old.jpg']);
  const artistId = ctx.id('Old');
  bind(ctx, artistId, 'P', 'Old', ['88']);
  control(ctx, 'P', 'ControlP', ['99']);
  work(ctx, { owner: artistId, pid: 101, sources: [['P', '101']], versions: [['P', '101', '88']] });

  const result = await job(ctx, events).run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_uncertain']);
  assert.deepEqual(rows(ctx), [['P', '101', 'available']]);
  assert.deepEqual(events, []);
  assert.equal(ctx.identityRepo.currentName(artistId), 'Old');
});

test('946 r19 F-01 K 分类请求换掉作品号不得采信，Y 行不置位', async (t) => {
  const ctx = await setup(t, (req, res) => {
    const u = new URL(req.url, 'http://audit.invalid');
    if (u.pathname === '/post.json' && u.searchParams.has('api_version')) {
      res.writeHead(302, { location: '/post.json?tags=id%3A999' });
      return res.end();
    }
    if (u.pathname === '/post.json') {
      return json(res, { tags: { WrongWorkArtist: 'artist' } });
    }
    return json(res, [{ name: u.searchParams.get('name') }]);
  }, ['Old/yande.re 201 test.jpg']);
  const artistId = ctx.id('Old');
  bind(ctx, artistId, 'Y', 'Old');
  control(ctx, 'Y', 'ControlY');
  work(ctx, { owner: artistId, pid: 301, yid: '201', sources: [['P', '301'], ['Y', '201']] });

  const result = await job(ctx).run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['temporary']);
  assert.deepEqual(rows(ctx), [['P', '301', 'available'], ['Y', '201', 'available']]);
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot), ['Old']);
});

test('946 r19 F-02 B2 对照画师的两个账号逐个尝试，使用 99', async (t) => {
  const ctx = await setup(t, (req, res) => {
    const u = new URL(req.url, 'http://audit.invalid');
    if (u.pathname === '/ajax/illust/101') {
      return json(res, { error: false, body: { id: 101, userId: 88 } });
    }
    if (u.pathname === '/ajax/user/99') {
      return json(res, { error: false, body: { userId: 99, name: 'ControlP' } });
    }
    return json(res, { error: true, message: PIXIV_MISSING, body: [] }, 404);
  }, ['Old/101 p0 Old.jpg']);
  const artistId = ctx.id('Old');
  bind(ctx, artistId, 'P', 'Old', ['88']);
  control(ctx, 'P', 'FirstCandidate', ['88', '99']);
  work(ctx, { owner: artistId, pid: 101, sources: [['P', '101']], versions: [['P', '101', '88']] });

  const result = await job(ctx).run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
  assert.deepEqual(rows(ctx), [['P', '101', 'unavailable_confirmed']]);
});

test('946 r19 F-02 B3 同名对照跳过，使用后续 ControlY', async (t) => {
  const ctx = await setup(t, (req, res) => {
    const u = new URL(req.url, 'http://audit.invalid');
    if (u.pathname === '/post.json') return json(res, { tags: { BoundY: 'artist' } });
    const name = u.searchParams.get('name');
    return json(res, name === 'ControlY' ? [{ id: 9, name: 'ControlY' }] : []);
  }, ['Old/yande.re 201 test.jpg']);
  const artistId = ctx.id('Old');
  bind(ctx, artistId, 'Y', 'BoundY');
  control(ctx, 'Y', 'BoundY');
  control(ctx, 'Y', 'ControlY');
  work(ctx, { owner: artistId, pid: 301, yid: '201', sources: [['P', '301'], ['Y', '201']] });

  const result = await job(ctx).run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
  assert.deepEqual(rows(ctx), [['P', '301', 'available'], ['Y', '201', 'unavailable_confirmed']]);
});

test('946 r19 F-03 I P 不确定不中止 Y 判定，Y 缺失照常置位且不改名', async (t) => {
  const ctx = await setup(t, (req, res) => {
    const u = new URL(req.url, 'http://audit.invalid');
    if (u.pathname === '/ajax/illust/101') {
      return json(res, { error: false, body: { id: 101, userId: 88 } });
    }
    if (u.pathname.startsWith('/ajax/user/')) {
      res.writeHead(403, { 'cf-mitigated': 'challenge', 'content-type': 'application/json' });
      return res.end('{}');
    }
    if (u.pathname === '/post.json') return json(res, { tags: { BoundY: 'artist' } });
    const name = u.searchParams.get('name');
    return json(res, name === 'ControlY' ? [{ id: 9, name: 'ControlY' }] : []);
  }, ['Old/101 p0 Old.jpg', 'Old/yande.re 201 test.jpg']);
  const artistId = ctx.id('Old');
  bind(ctx, artistId, 'P', 'Old', ['88']);
  bind(ctx, artistId, 'Y', 'BoundY');
  control(ctx, 'Y', 'ControlY');
  work(ctx, { owner: artistId, pid: 101, yid: '201', sources: [['P', '101'], ['Y', '201']], versions: [['P', '101', '88']] });

  const result = await job(ctx).run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_uncertain']);
  assert.deepEqual(rows(ctx), [['P', '101', 'available'], ['Y', '201', 'unavailable_confirmed']]);
  assert.equal(ctx.identityRepo.currentName(artistId), 'Old');
});

test('946 r19 F-04 E2 只有 yid 归属的 Y 作品也要写缺失，其他画师与字节不动', async (t) => {
  const ctx = await setup(t, (req, res) => {
    const u = new URL(req.url, 'http://audit.invalid');
    if (u.pathname === '/post.json') {
      const id = u.searchParams.get('tags');
      return json(res, { tags: id === 'id:201' ? { BoundY: 'artist' } : { Other: 'artist' } });
    }
    const name = u.searchParams.get('name');
    if (name === 'BoundY') return json(res, []);
    return json(res, [{ id: 9, name }]);
  }, ['Old/yande.re 201 test.jpg', 'Other/yande.re 202 other.jpg']);
  const oldId = ctx.id('Old');
  const otherId = ctx.id('Other');
  bind(ctx, oldId, 'Y', 'BoundY');
  bind(ctx, otherId, 'Y', 'Other');
  control(ctx, 'Y', 'ControlY');
  work(ctx, { owner: oldId, pid: 301, yid: '201', sources: [['Y', '201']] });
  work(ctx, { owner: otherId, pid: 302, yid: '202', sources: [['Y', '202']] });

  const result = await job(ctx).run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(rows(ctx), [['Y', '201', 'unavailable_confirmed'], ['Y', '202', 'available']]);
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, 'Old/yande.re 201 test.jpg'), 'utf8'), 'Old/yande.re 201 test.jpg');
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, 'Other/yande.re 202 other.jpg'), 'utf8'), 'Other/yande.re 202 other.jpg');
});

test('946 r19 F-05 J 登录受限优先于 404 专属正文，不置位', async (t) => {
  const ctx = await setup(t, (req, res) => {
    const u = new URL(req.url, 'http://audit.invalid');
    if (u.pathname === '/ajax/illust/101') {
      return json(res, { error: false, body: { id: 101, userId: 88 } });
    }
    if (u.pathname === '/ajax/user/99') {
      return json(res, { error: false, body: { userId: 99, name: 'ControlP' } });
    }
    return json(res, { error: true, message: PIXIV_MISSING, body: [] }, 404, { 'x-requires-login': '1' });
  }, ['Old/101 p0 Old.jpg']);
  const artistId = ctx.id('Old');
  bind(ctx, artistId, 'P', 'Old', ['88']);
  control(ctx, 'P', 'ControlP', ['99']);
  work(ctx, { owner: artistId, pid: 101, sources: [['P', '101']], versions: [['P', '101', '88']] });

  const result = await job(ctx).run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_uncertain']);
  assert.deepEqual(rows(ctx), [['P', '101', 'available']]);
  assert.equal(ctx.identityRepo.currentName(artistId), 'Old');
});

test('946 r19 F-06 反查契约只留消费字段与一处名称', async () => {
  const p = await resolveWorkArtist({
    source: 'P',
    workId: '101',
    clientFor: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
      fetchUser: async () => ({ ok: true, user: { uid: '88', name: 'NewP' } }),
    }),
  });
  assert.deepEqual(Object.keys(p).sort(), ['accountUid', 'ok', 'strictObservation']);
  assert.equal('name' in p, false);

  const y = await resolveWorkArtist({
    source: 'Y',
    workId: '201',
    clientFor: () => ({ fetchPostTags: async () => ({ ok: true, tags: { NewY: 'artist' } }) }),
  });
  assert.deepEqual(Object.keys(y).sort(), ['name', 'ok']);

  const failed = await resolveWorkArtist({ source: 'Y', workId: '201', clientFor: () => null });
  assert.deepEqual(Object.keys(failed).sort(), ['ok', 'reason']);

  const danbooru = createDanbooruClient({ origin: 'https://d.test' });
  const server = http.createServer((req, res) => json(res, { id: 301, tag_string_artist: 'NewD' }));
  const port = await listenFree(server);
  try {
    const fetched = await createDanbooruClient({ origin: `http://127.0.0.1:${port}` }).fetchPost('301');
    assert.deepEqual(Object.keys(fetched.work), ['artistTag']);
  } finally {
    server.closeAllConnections();
    server.close();
  }
  assert.equal(typeof danbooru.fetchPost, 'function');
});
