import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryWithScanner } from '../library/_library-with-scanner.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-rename-cache-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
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
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { libraryRoot, db, identityRepo, library };
}

async function seedArtist(ctx, folder, fileName, standardName = folder) {
  const oldDir = path.join(ctx.libraryRoot, folder);
  fs.mkdirSync(oldDir, { recursive: true });
  fs.writeFileSync(path.join(oldDir, fileName), 'bytes');
  await ctx.library.scanner.scan();
  const artistId = ctx.identityRepo.listArtists().find((a) => ctx.identityRepo.currentName(a.id) === folder).id;
  ctx.identityRepo.setSourceName(artistId, 'y', standardName);
  return artistId;
}

test('7 天缓存期内重启后跳过已成功检查（改名或未变更）的画师，到期后重查', async (t) => {
  const ctx = fixture(t);
  await seedArtist(ctx, '旧名A', '1001 p0 旧名A.jpg', '新名A');
  await seedArtist(ctx, '稳定B', '1002 p0 稳定B.jpg', '稳定B');

  let clock = 1_700_000_000_000;
  let calls = 0;
  const makeJob = () => createStartupArtistRename({
    db: ctx.db,
    now: () => clock,
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: async ({ artistId, source }) => {
      calls += 1;
      const name = ctx.identityRepo.currentSourceNames(artistId)?.y;
      return {
        ok: true,
        names: [{ source, name }],
        uid: String(artistId),
        observation: { verdict: 'present', reason: 'user_id_match' },
      };
    },
    exists: async () => ({ verdict: 'present' }),
    publish: () => {},
  });

  const first = await makeJob().run();
  assert.equal(first.renamed, 1);
  assert.deepEqual(first.skipped, []);
  const callsAfterFirst = calls;
  assert.ok(callsAfterFirst >= 2);

  // 模拟重启：新建 job 实例，仍在 7 天内（差 1 秒到期）
  clock += SEVEN_DAYS_MS - 1000;
  const cached = await makeJob().run();
  assert.deepEqual(cached, { renamed: 0, skipped: [] });
  assert.equal(calls, callsAfterFirst, '缓存期内不应再次发起网络查询');

  // 满 7 天到期：再次查询
  clock += 1000;
  const expired = await makeJob().run();
  assert.deepEqual(expired, { renamed: 0, skipped: [] });
  assert.ok(calls > callsAfterFirst, '缓存到期后应重新发起网络查询');
});

test('失败或跳过的画师不写缓存，下次启动仍会重查', async (t) => {
  const ctx = fixture(t);
  await seedArtist(ctx, '失败C', '1003 p0 失败C.jpg', '新名C');

  let clock = 1_700_000_000_000;
  let calls = 0;
  let fail = true;
  const makeJob = () => createStartupArtistRename({
    db: ctx.db,
    now: () => clock,
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: async ({ artistId, source }) => {
      calls += 1;
      if (fail) return { ok: false, reason: 'temporary' };
      return {
        ok: true,
        names: [{ source, name: '新名C' }],
        uid: String(artistId),
        observation: { verdict: 'present', reason: 'user_id_match' },
      };
    },
    exists: async () => ({ verdict: 'present' }),
    publish: () => {},
  });

  const first = await makeJob().run();
  assert.equal(first.renamed, 0);
  assert.equal(first.skipped.length, 1);
  assert.equal(first.skipped[0].reason, 'temporary');
  const callsAfterFail = calls;

  fail = false;
  clock += 60_000;
  const retry = await makeJob().run();
  assert.equal(retry.renamed, 1);
  assert.ok(calls > callsAfterFail, '失败的画师不得被缓存跳过');
});
