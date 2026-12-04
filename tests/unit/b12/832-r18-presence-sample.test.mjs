// B12 M3 r18 F-02：只有盘上实际存在的文件可作改名样本。
// 已移走的历史行不驱动反查与改名；全部缺失时零请求、不改名。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryWithScanner } from '../../integration/library/_library-with-scanner.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';

async function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-r18-832-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(path.join(libraryRoot, 'Old'), { recursive: true });
  fs.writeFileSync(path.join(libraryRoot, 'Old', '101 p0 Old.jpg'), 'bytes');
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  for (const source of ['P', 'Y', 'D']) {
    db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?')
      .run(`https://${source.toLowerCase()}.test`, source);
  }
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryWithScanner({ db, identityRepo, config: { libraryRoot }, schedule: () => {} });
  await library.scanner.scan();
  const artistId = identityRepo.listArtists()[0].id;
  identityRepo.addAccount({ artistId, platform: 'P', accountUid: '88' });
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, identityRepo, library, libraryRoot, artistId };
}

test('832 r18 F-02 已移走的本地文件不作样本（STALE_LOCAL_FILE）', async (t) => {
  const ctx = await fixture(t);
  fs.unlinkSync(path.join(ctx.libraryRoot, 'Old', '101 p0 Old.jpg'));
  await ctx.library.verifyAtStartup();
  assert.equal(ctx.library.repo.listFiles(ctx.artistId)[0].present, 0);

  const lookups = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: async (request) => {
      lookups.push(request);
      return { ok: true, names: [{ source: 'P', name: 'PixivNow' }], uid: '88' };
    },
    exists: async () => ({ verdict: 'present' }),
    publish: () => {},
  });

  const result = await job.run();

  assert.deepEqual(lookups, []);
  assert.deepEqual(result, {
    renamed: 0,
    skipped: [{ artistId: ctx.artistId, from: 'Old', reason: 'no_local_sample' }],
  });
  assert.equal(ctx.identityRepo.currentName(ctx.artistId), 'Old');
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot), ['Old']);
  assert.deepEqual(fs.readdirSync(path.join(ctx.libraryRoot, 'Old')), []);
});

test('832 r18 F-02 在盘文件仍作样本，缺失行不占样本名额', async (t) => {
  const ctx = await fixture(t);
  fs.writeFileSync(path.join(ctx.libraryRoot, 'Old', '102 p0 Old.jpg'), 'bytes');
  await ctx.library.scanner.scan();
  fs.unlinkSync(path.join(ctx.libraryRoot, 'Old', '102 p0 Old.jpg'));
  await ctx.library.verifyAtStartup();

  const lookups = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: async (request) => {
      lookups.push(request.workId);
      return {
        ok: true,
        names: [{ source: 'P', name: 'PixivNow' }],
        uid: '88',
        observation: { verdict: 'present', reason: 'user_id_match', name: 'PixivNow' },
      };
    },
    exists: async () => ({ verdict: 'present' }),
    publish: () => {},
  });

  const result = await job.run();

  assert.deepEqual(lookups, ['101']);
  assert.equal(result.renamed, 1);
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot), ['PixivNow']);
});
