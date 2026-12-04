// B12 M3 r18 F-01：缺失结论只作用于与本画师已绑定来源同一身份的作品行。
// 外来 UID 的缺失不得写成本画师另一个账号的作品状态。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createLibraryWithScanner } from '../../integration/library/_library-with-scanner.js';
import { createStartupArtistRenameWiring } from '../../../src/server/wiring/startup-artist-rename.js';

const PIXIV_MISSING = 'User has left pixiv or the user ID does not exist.';

function granted(port) {
  return { hasEligible: true, wait: Promise.resolve({ port, release() {} }), cancel: () => false };
}

function reply(status, body) {
  return { ok: true, status, errorKind: null, body: JSON.stringify(body), headers: {} };
}

async function fixture(t, { files, own = [], other = [], works, ownY = null }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-r18-'));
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
  for (const uid of own) identityRepo.addAccount({ artistId, platform: 'P', accountUid: uid });
  if (ownY) identityRepo.setSourceName(artistId, 'y', ownY);
  const otherId = identityRepo.createArtist();
  for (const uid of other) identityRepo.addAccount({ artistId: otherId, platform: 'P', accountUid: uid });
  for (const { pid, owner, uid, links = [], yid = null } of works) {
    const work = db.prepare('INSERT INTO work (created_at) VALUES (1)').run();
    db.prepare("INSERT INTO work_source (work_id, source, source_pid) VALUES (?, 'P', ?)")
      .run(work.lastInsertRowid, pid);
    for (const [source, sourcePid] of links) {
      db.prepare('INSERT INTO work_source (work_id, source, source_pid) VALUES (?, ?, ?)')
        .run(work.lastInsertRowid, source, sourcePid);
    }
    db.prepare('INSERT INTO work_version (work_id, source, source_pid, source_work_id, created_at) VALUES (?, ?, ?, ?, 1)')
      .run(work.lastInsertRowid, 'P', pid, uid);
    db.prepare('INSERT INTO work_attribution (pid, main_artist_id, yid) VALUES (?, ?, ?)')
      .run(pid, owner === 'other' ? otherId : artistId, yid);
  }
  const control = identityRepo.createArtist();
  identityRepo.setSourceName(control, 'p', 'ControlP');
  identityRepo.setSourceName(control, 'y', 'ControlY');
  identityRepo.addAccount({ artistId: control, platform: 'P', accountUid: '99' });
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, identityRepo, attributionRepo, library, libraryRoot, artistId };
}

function jobFor(ctx, uid) {
  return createStartupArtistRenameWiring({
    db: ctx.db,
    identityRepo: ctx.identityRepo,
    attributionRepo: ctx.attributionRepo,
    library: ctx.library,
    clientFor: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: uid } }),
      fetchUser: async () => ({ ok: false, outcome: 'user_missing', user: null }),
    }),
    pool: { existencePorts: () => [7911], acquire: () => granted(7911) },
    publishPanel: () => {},
    httpGet: async (url) => {
      const id = new URL(url).pathname.split('/').pop();
      return id === '99'
        ? reply(200, { error: false, body: { userId: '99', name: 'ControlP' } })
        : reply(404, { error: true, message: PIXIV_MISSING, body: [] });
    },
    logger: () => {},
  });
}

function rowsOf(ctx) {
  return ctx.db.prepare('SELECT source, source_pid, status FROM work_source ORDER BY source, source_pid')
    .all().map((row) => [row.source, row.source_pid, row.status]);
}

test('946 r18 F-01 外来 UID 的缺失结论不写本画师行（FOREIGN_ABSENCE）', async (t) => {
  const ctx = await fixture(t, {
    files: ['101 p0 Old.jpg'],
    own: ['77'],
    other: ['88'],
    works: [
      { pid: '101', owner: 'other', uid: '88' },
      { pid: '103', owner: 'self', uid: '77' },
    ],
  });

  const result = await jobFor(ctx, '88').run();

  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
  assert.deepEqual(rowsOf(ctx), [
    ['P', '101', 'available'],
    ['P', '103', 'available'],
  ]);
  assert.equal(ctx.identityRepo.currentName(ctx.artistId), 'Old');
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot), ['Old']);
});

test('946 r18 F-01 本画师自己账号确认缺失时置位同 UID 的行', async (t) => {
  const ctx = await fixture(t, {
    files: ['101 p0 Old.jpg'],
    own: ['88'],
    works: [
      { pid: '101', owner: 'self', uid: '88' },
      { pid: '103', owner: 'self', uid: '88' },
    ],
  });

  const result = await jobFor(ctx, '88').run();

  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
  assert.deepEqual(rowsOf(ctx), [
    ['P', '101', 'unavailable_confirmed'],
    ['P', '103', 'unavailable_confirmed'],
  ]);
  assert.equal(ctx.identityRepo.currentName(ctx.artistId), 'Old');
});

test('946 r18 F-01 同一画师名下 UID 不同的作品行保持原状态', async (t) => {
  const ctx = await fixture(t, {
    files: ['101 p0 Old.jpg'],
    own: ['88', '77'],
    works: [
      { pid: '101', owner: 'self', uid: '88' },
      { pid: '103', owner: 'self', uid: '77' },
    ],
  });

  await jobFor(ctx, '88').run();

  assert.deepEqual(rowsOf(ctx), [
    ['P', '101', 'unavailable_confirmed'],
    ['P', '103', 'available'],
  ]);
});

function yJobFor(ctx, artistName) {
  return createStartupArtistRenameWiring({
    db: ctx.db,
    identityRepo: ctx.identityRepo,
    attributionRepo: ctx.attributionRepo,
    library: ctx.library,
    clientFor: () => ({
      fetchPostTags: async () => ({ ok: true, outcome: 'ok', tags: { [artistName]: 'artist' } }),
    }),
    pool: { existencePorts: () => [7911], acquire: () => granted(7911) },
    publishPanel: () => {},
    httpGet: async (url) => {
      const name = new URL(url).searchParams.get('name');
      return name === 'ControlY' ? reply(200, [{ id: 9, name: 'ControlY' }]) : reply(200, []);
    },
    logger: () => {},
  });
}

test('946 r18 F-01 名字站点按已绑定同名来源置位', async (t) => {
  const ctx = await fixture(t, {
    files: ['yande.re 201 Old.jpg'],
    ownY: 'Old',
    works: [{ pid: '101', owner: 'self', uid: '88', links: [['Y', '201']], yid: '201' }],
  });

  const result = await yJobFor(ctx, 'Old').run();

  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
  assert.deepEqual(rowsOf(ctx), [
    ['P', '101', 'available'],
    ['Y', '201', 'unavailable_confirmed'],
  ]);
});

test('946 r18 F-01 名字站点外来名字不置位本画师行', async (t) => {
  const ctx = await fixture(t, {
    files: ['yande.re 201 Old.jpg'],
    ownY: 'Old',
    works: [{ pid: '101', owner: 'self', uid: '88', links: [['Y', '201']], yid: '201' }],
  });

  const result = await yJobFor(ctx, 'Other').run();

  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
  assert.deepEqual(rowsOf(ctx), [
    ['P', '101', 'available'],
    ['Y', '201', 'available'],
  ]);
});
