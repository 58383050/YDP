// B12 M3 r17：收二审第五轮 F-01…F-05（946、832）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

import { httpGet } from '../../../src/server/platform/http-get.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { confirmArtistAbsence, createArtistExistenceProbe } from '../../../src/server/identity/artist-existence.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createLibraryWithScanner } from '../../integration/library/_library-with-scanner.js';
import { createStartupArtistRenameWiring } from '../../../src/server/wiring/startup-artist-rename.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';
import { resolveWorkArtist } from '../../../src/server/identity/work-artist.js';
import { listenFree } from '../../integration/_listen.js';

const PIXIV_MISSING = 'User has left pixiv or the user ID does not exist.';

function granted(port) {
  return { hasEligible: true, wait: Promise.resolve({ port, release() {} }), cancel: () => false };
}

function reply(status, body) {
  return { ok: true, status, errorKind: null, body: JSON.stringify(body), headers: {} };
}

test('946 r17 F-01 同站换端点与身份查询参数改写都不采信', async (t) => {
  let port = 0;
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://audit.invalid');
    const json = (body) => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    const loopback = String(req.headers.host ?? '').startsWith('127.0.0.1');
    if (loopback && url.pathname === '/ajax/user/99' && url.searchParams.get('full') === '1') {
      res.writeHead(302, { location: '/ajax/user/99?full=0' });
      res.end();
      return;
    }
    if (loopback && url.pathname === '/ajax/user/77') {
      res.writeHead(302, { location: '/ajax/unrelated-endpoint' });
      res.end();
      return;
    }
    if (loopback && url.pathname === '/ajax/user/55') {
      res.writeHead(302, { location: `http://localhost:${port}/ajax/user/55` });
      res.end();
      return;
    }
    if (url.pathname === '/ajax/unrelated-endpoint') {
      json({ error: false, body: { userId: '77', name: 'WrongEndpoint' } });
      return;
    }
    json({ error: false, body: { userId: url.pathname.split('/').pop(), name: 'QueryOnly' } });
  });
  port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const origin = `http://127.0.0.1:${port}`;
  const client = createPixivClient({ origin });

  const direct = await client.fetchUser('88');
  assert.equal(direct.ok, true);
  assert.equal(direct.user.name, 'QueryOnly');

  for (const uid of ['99', '77', '55']) {
    const rejected = await client.fetchUser(uid);
    assert.equal(rejected.ok, false, uid);
    assert.equal(rejected.outcome, 'wrong_endpoint', uid);
  }

  const probe = createArtistExistenceProbe({ originOf: () => origin, httpGet }).probe;
  assert.equal((await probe({ platform: 'P', uid: '77' })).verdict, 'uncertain');
  assert.equal((await probe({ platform: 'P', uid: '55' })).verdict, 'uncertain');
  assert.equal((await probe({ platform: 'P', uid: '99' })).verdict, 'uncertain');
  assert.equal((await probe({ platform: 'P', uid: '88' })).verdict, 'present');
});

async function fixture(t, { files, owners }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-r17-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(path.join(libraryRoot, 'Old'), { recursive: true });
  for (const name of files) fs.writeFileSync(path.join(libraryRoot, 'Old', name), name);
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  for (const source of ['P', 'Y', 'D']) {
    db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?')
      .run(`https://${source.toLowerCase()}.test`, source);
  }
  const identityRepo = createIdentityRepository(db);
  const attributionRepo = createAttributionRepository(db);
  const library = createLibraryWithScanner({ db, identityRepo, config: { libraryRoot }, schedule: () => {} });
  await library.scanner.scan();
  const artistId = identityRepo.listArtists()[0].id;
  identityRepo.addAccount({ artistId, platform: 'P', accountUid: '88' });
  const other = identityRepo.createArtist();
  const workOf = (pid, owner, uid) => {
    const work = db.prepare('INSERT INTO work (created_at) VALUES (1)').run();
    const workId = Number(work.lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid) VALUES (?, 'P', ?)").run(workId, pid);
    if (uid) {
      db.prepare('INSERT INTO work_version (work_id, source, source_pid, source_work_id, created_at) VALUES (?, ?, ?, ?, 1)')
        .run(workId, 'P', pid, uid);
    }
    db.prepare('INSERT INTO work_attribution (pid, main_artist_id) VALUES (?, ?)').run(pid, owner);
    return workId;
  };
  const workIds = {};
  for (const [pid, owner, uid] of owners) workIds[pid] = workOf(pid, owner === 'other' ? other : artistId, uid);
  const control = identityRepo.createArtist();
  identityRepo.setSourceName(control, 'p', 'ControlP');
  identityRepo.addAccount({ artistId: control, platform: 'P', accountUid: '99' });
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, identityRepo, attributionRepo, library, artistId, other, control, workIds };
}

function jobFor(ctx, { clientFor, httpGet: get }) {
  return createStartupArtistRenameWiring({
    db: ctx.db,
    identityRepo: ctx.identityRepo,
    attributionRepo: ctx.attributionRepo,
    library: ctx.library,
    clientFor,
    pool: { existencePorts: () => [7911], acquire: () => granted(7911) },
    publishPanel: () => {},
    httpGet: get,
    logger: () => {},
  });
}

test('946 r17 F-02 画师确认缺失按归属选行，目录成员不代替归属', async (t) => {
  const ctx = await fixture(t, {
    files: ['101 p0 Old.jpg', '102 p0 Old.jpg'],
    owners: [['101', 'self', '88'], ['102', 'other', '77'], ['103', 'self', '88']],
  });
  ctx.db.prepare("INSERT INTO work_source (work_id, source, source_pid) VALUES (?, 'Y', '201')")
    .run(ctx.workIds['101']);
  const get = async (url) => {
    const uid = decodeURIComponent(new URL(url).pathname.split('/').pop());
    if (uid === '99') return reply(200, { error: false, body: { userId: '99', name: 'ControlP' } });
    return reply(404, { error: true, message: PIXIV_MISSING, body: [] });
  };
  const job = jobFor(ctx, {
    clientFor: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
      fetchUser: async () => ({ ok: false, outcome: 'user_missing', user: null }),
    }),
    httpGet: get,
  });

  const result = await job.run();

  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
  const rows = ctx.db.prepare('SELECT source, source_pid, status FROM work_source ORDER BY source, source_pid')
    .all().map((row) => [row.source, row.source_pid, row.status]);
  assert.deepEqual(rows, [
    ['P', '101', 'unavailable_confirmed'],
    ['P', '102', 'available'],
    ['P', '103', 'unavailable_confirmed'],
    ['Y', '201', 'available'],
  ]);
  assert.equal(fs.readFileSync(path.join(ctx.library.pathConfig.root(), 'Old', '101 p0 Old.jpg'), 'utf8'), '101 p0 Old.jpg');
  assert.equal(ctx.identityRepo.currentName(ctx.artistId), 'Old');
});

test('946 r17 F-03 D 同站多名保持不确定，单名照常判定', async (t) => {
  const ctx = await fixture(t, {
    files: ['D_301 Old.jpg'],
    owners: [['301', 'self']],
  });
  ctx.db.prepare("INSERT INTO work_source (work_id, source, source_pid) VALUES (?, 'D', '301')")
    .run(ctx.workIds['301']);
  const control = ctx.identityRepo.createArtist();
  ctx.identityRepo.setSourceName(control, 'd', 'ControlD');
  const asked = [];
  const job = jobFor(ctx, {
    clientFor: () => ({ fetchPost: async () => ({ ok: true, outcome: 'ok', work: { sourcePid: '301', artistTag: 'DOne DTwo' } }) }),
    httpGet: async (url) => {
      const name = new URL(url).searchParams.get('search[name]');
      asked.push(name);
      return name === 'ControlD' ? reply(200, [{ id: 9, name: 'ControlD' }]) : reply(200, []);
    },
  });

  const result = await job.run();

  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_uncertain']);
  assert.deepEqual(asked, []);
  const row = ctx.db.prepare("SELECT status FROM work_source WHERE source = 'D' AND source_pid = '301'").get();
  assert.equal(row.status, 'available');
  assert.equal(ctx.identityRepo.currentName(ctx.artistId), 'Old');

  const single = await resolveWorkArtist({
    source: 'D',
    workId: '301',
    clientFor: () => ({ fetchPost: async () => ({ ok: true, work: { sourcePid: '301', artistTag: 'DLive' } }) }),
  });
  assert.equal(single.ok, true);
  assert.equal(single.name, 'DLive');
});

function renameContext({ files, sourceNames = {} }) {
  const state = { name: 'Old', folder: 'Old', sourceNames: { ...sourceNames } };
  return {
    state,
    identityRepo: {
      transaction: (fn) => fn(),
      nameSourceOrder: () => ['Y', 'D', 'P'],
      currentSourceNames: () => state.sourceNames,
      currentName: () => state.name,
      setSourceName: (_id, source, value) => { state.sourceNames[source] = value; },
      setCurrentName: (_id, value) => { state.name = value; },
      listArtists: () => [{ id: 1 }],
      listAccounts: () => [],
    },
    library: {
      repo: {
        listFolders: () => [{ artist_id: 1, rel_path: state.folder }],
        listFiles: () => files.map((rel_path) => ({ rel_path, present: 1 })),
      },
      renamer: {
        renameArtistFolderWithIdentity: (request) => {
          request.applyIdentity?.();
          state.folder = request.standardName;
          return { ok: true, renamed: true };
        },
      },
    },
  };
}

test('946 r17 F-04 未过闸的库存来源名不参与选名', async () => {
  const ctx = renameContext({ files: ['101 p0 Old.jpg'], sourceNames: { y: 'StoredY' } });
  const resolved = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: async ({ source, workId }) => {
      resolved.push(`${source}:${workId}`);
      return {
        ok: true,
        names: [{ source: 'P', name: 'PixivLive' }],
        uid: '88',
        observation: { verdict: 'present', reason: 'user_id_match', name: 'PixivLive' },
        port: 7911,
      };
    },
    exists: async () => ({ verdict: 'present' }),
  });

  const result = await job.run();

  assert.deepEqual(resolved, ['P:101']);
  assert.equal(result.renamed, 1);
  assert.equal(ctx.state.folder, 'PixivLive');
});

test('946 r17 F-05 确认链无死分支与死字段', async () => {
  const source = fs.readFileSync(path.join(process.cwd(), 'src/server/identity/artist-existence.js'), 'utf8');
  for (const dead of ['Array.isArray(ports)', "initial.verdict === 'present'", 'exact.id']) {
    assert.equal(source.includes(dead), false, dead);
  }
  const probe = createArtistExistenceProbe({
    originOf: () => 'https://y.test',
    httpGet: async () => ({ ok: true, status: 200, errorKind: null, body: '[{"id":55774,"name":"$ami"}]', headers: {} }),
  }).probe;
  const exact = await probe({ platform: 'Y', name: '$ami' });
  assert.equal(exact.verdict, 'present');
  assert.equal('id' in exact, false);
  const noPorts = await confirmArtistAbsence({
    probe: async () => ({ verdict: 'absent' }),
    control: async () => ({ verdict: 'present' }),
    target: { platform: 'Y', name: 'gone' },
    controls: [{ platform: 'Y', name: 'ctl' }],
    ports: [],
  });
  assert.equal(noPorts.verdict, 'uncertain');
  assert.equal(noPorts.reason, 'no_port');
});
