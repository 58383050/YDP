import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryWithScanner } from '../library/_library-with-scanner.js';
import { PANEL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-946-'));
  const libraryRoot = path.join(dir, 'library');
  const packageRoot = path.join(dir, 'package');
  fs.mkdirSync(libraryRoot);
  fs.mkdirSync(packageRoot);
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryWithScanner({
    db,
    identityRepo,
    config: { libraryRoot },
    schedule: () => {},
    attributionRepo: null,
  });
  library.pathConfig.setPackageRoot(packageRoot);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { dir, libraryRoot, packageRoot, db, identityRepo, library };
}

async function seedArtist(ctx, folder, files, standardName) {
  const oldDir = path.join(ctx.libraryRoot, folder);
  fs.mkdirSync(oldDir, { recursive: true });
  for (const [name, bytes] of Object.entries(files)) {
    const target = path.join(oldDir, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
    fs.mkdirSync(path.join(ctx.packageRoot, folder), { recursive: true });
    const packaged = path.join(ctx.packageRoot, folder, name.replace(/\.jpg$/, '.mpkg'));
    fs.mkdirSync(path.dirname(packaged), { recursive: true });
    fs.writeFileSync(packaged, bytes);
  }
  await ctx.library.scanner.scan();
  const artistId = ctx.identityRepo.listArtists().find((artist) => ctx.identityRepo.currentName(artist.id) === folder).id;
  ctx.identityRepo.setSourceName(artistId, 'y', standardName);
  return artistId;
}

test('946 目录名与标准名不同时图库、子目录图片与包根三处一起改', async (t) => {
  const ctx = fixture(t);
  const artistId = await seedArtist(ctx, '旧名', {
    '144510338 p0 旧名.jpg': 'gallery-bytes',
    'sub/150385156 p0 旧名.jpg': 'sub-bytes',
  }, '新名');
  const events = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: async ({ source }) => ({
      ok: true,
      names: [{ source, name: '新名' }],
      uid: '18026',
      observation: { verdict: 'present', reason: 'user_id_match' },
    }),
    exists: async () => ({ verdict: 'present' }),
    publish: (detail) => events.push(detail),
  });

  const result = await job.run();

  assert.deepEqual(result, { renamed: 1, skipped: [] });
  assert.equal(result.failed, undefined);
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot).sort(), ['新名']);
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, '新名', '144510338 p0 新名.jpg'), 'utf8'), 'gallery-bytes');
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, '新名', 'sub', '150385156 p0 新名.jpg'), 'utf8'), 'sub-bytes');
  assert.deepEqual(fs.readdirSync(ctx.packageRoot).sort(), ['新名']);
  assert.equal(fs.existsSync(path.join(ctx.packageRoot, '新名', '144510338 p0 新名.mpkg')), true);
  assert.equal(ctx.library.repo.getFolder(artistId).rel_path, '新名');
  assert.equal(ctx.identityRepo.currentName(artistId), '新名');
  assert.equal(events[0].kind, 'artist-rename');
  assert.equal(events[0].artistId, artistId);
  assert.equal(events[0].from, '旧名');
  assert.equal(events[0].to, '新名');
  const secondRun = await job.run();
  assert.deepEqual(secondRun, { renamed: 0, skipped: [] });
});

test('946 目标目录被占用只跳过该画师，其他画师继续改名', async (t) => {
  const ctx = fixture(t);
  await seedArtist(ctx, '阻塞画师', { '901 p0 阻塞画师.jpg': 'blocked' }, '占用中');
  fs.mkdirSync(path.join(ctx.libraryRoot, '占用中'));
  const other = await seedArtist(ctx, '其他画师', { '902 p0 其他画师.jpg': 'other', '903 p0 其他画师.jpg': 'other2' }, '其他标准名');
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: async ({ artistId, source }) => ({
      ok: true,
      names: [{ source, name: artistId === other ? '其他标准名' : '占用中' }],
      uid: String(artistId),
      observation: { verdict: 'present', reason: 'user_id_match' },
    }),
    exists: async () => ({ verdict: 'present' }),
    publish: () => {},
  });

  const result = await job.run();

  assert.equal(result.renamed, 1);
  assert.equal(result.skipped.filter((item) => item.reason === 'target_folder_exists').length, 1);
  assert.equal(result.skipped.length, 2);
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, '阻塞画师')), true);
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, '占用中', 'kept')), false);
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, '其他标准名')), true);
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, '其他标准名', '902 p0 其他标准名.jpg'), 'utf8'), 'other');
});

test('946 网络失败保留原名、不广播 panel-changed', async (t) => {
  const ctx = fixture(t);
  await seedArtist(ctx, '原画师名', { '903 p0 原画师名.jpg': 'kept' }, '站点新名');
  const events = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: async () => ({ ok: false, reason: 'network' }),
    publish: (type) => events.push(type),
  });

  const result = await job.run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['network']);
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, '原画师名')), true);
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, '站点新名')), false);
  assert.deepEqual(events, []);
});

test('946 单个代表作品反查失败时该画师保留原名并跳过', async (t) => {
  const ctx = fixture(t);
  await seedArtist(ctx, '部分失败画师', {
    '901 p0 部分失败画师.jpg': 'failed-sample',
    '902 p0 部分失败画师.jpg': 'success-sample',
  }, '新标准名');
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: async ({ workId }) => {
      if (workId === '901') return { ok: false, reason: 'temporary' };
      return { ok: true, names: [{ source: 'Y', name: '新标准名' }], uid: '' };
    },
    publish: () => {},
  });

  const result = await job.run();

  assert.deepEqual(result, { renamed: 0, skipped: [{ artistId: ctx.identityRepo.listArtists()[0].id, from: '部分失败画师', reason: 'temporary' }] });
  assert.equal(ctx.identityRepo.currentName(ctx.identityRepo.listArtists()[0].id), '部分失败画师');
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, '部分失败画师')), true);
});
