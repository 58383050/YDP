// B12 M3 r15 F-05：画师确认缺失后，该画师绑定来源的作品行置 unavailable_confirmed；
// 本地字节与记录不删。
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

async function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-r15-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(path.join(libraryRoot, 'Old'), { recursive: true });
  const localFile = path.join(libraryRoot, 'Old', '101 p0 Old.jpg');
  fs.writeFileSync(localFile, 'local-bytes');
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  db.prepare("UPDATE source_adapter SET target_domain = 'https://p.test' WHERE source = 'P'").run();
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryWithScanner({ db, identityRepo, config: { libraryRoot }, schedule: () => {} });
  await library.scanner.scan();
  const artistId = identityRepo.listArtists()[0].id;
  identityRepo.addAccount({ artistId, platform: 'P', accountUid: '88' });
  const work = db.prepare('INSERT INTO work (created_at) VALUES (1)').run();
  db.prepare("INSERT INTO work_source (work_id, source, source_pid) VALUES (?, 'P', '101')").run(work.lastInsertRowid);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, source_work_id, created_at) VALUES (?, 'P', '101', '88', 1)")
    .run(work.lastInsertRowid);
  db.prepare('INSERT INTO work_attribution (pid, main_artist_id) VALUES (?, ?)').run('101', artistId);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, identityRepo, library, artistId, localFile };
}

function jobFor(ctx) {
  const httpGet = async (url) => {
    const uid = decodeURIComponent(new URL(url).pathname.split('/').pop());
    if (uid === '99') return reply(200, { error: false, body: { userId: '99', name: 'ControlP' } });
    return reply(404, { error: true, message: PIXIV_MISSING, body: [] });
  };
  return createStartupArtistRenameWiring({
    db: ctx.db,
    identityRepo: ctx.identityRepo,
    attributionRepo: createAttributionRepository(ctx.db),
    library: ctx.library,
    clientFor: (source) => (source === 'P'
      ? {
          fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
          fetchUser: async () => ({ ok: false, outcome: 'user_missing', user: null }),
        }
      : null),
    pool: {
      existencePorts: () => [7911],
      acquire: () => granted(7911),
    },
    publishPanel: () => {},
    httpGet,
    logger: () => {},
  });
}

test('946 r15 F-05 画师确认缺失后绑定来源的作品置 unavailable_confirmed，本地文件仍在', async (t) => {
  const ctx = await fixture(t);
  const control = ctx.identityRepo.createArtist();
  ctx.identityRepo.setSourceName(control, 'p', 'ControlP');
  ctx.identityRepo.addAccount({ artistId: control, platform: 'P', accountUid: '99' });

  const result = await jobFor(ctx).run();

  assert.deepEqual(result.skipped.map((skip) => skip.reason), ['artist_absent']);
  const row = ctx.db.prepare("SELECT status FROM work_source WHERE source = 'P' AND source_pid = '101'").get();
  assert.equal(row.status, 'unavailable_confirmed');
  assert.equal(fs.readFileSync(ctx.localFile, 'utf8'), 'local-bytes');
  assert.equal(ctx.identityRepo.currentName(ctx.artistId), 'Old');
  assert.equal(ctx.library.repo.listFiles(ctx.artistId).length, 1);
});

test('946 r15 F-05 未确认缺失（不确定）时不改作品状态', async (t) => {
  const ctx = await fixture(t);

  const result = await jobFor(ctx).run();

  assert.deepEqual(result.skipped.map((skip) => skip.reason), ['artist_uncertain']);
  const row = ctx.db.prepare("SELECT status FROM work_source WHERE source = 'P' AND source_pid = '101'").get();
  assert.equal(row.status, 'available');
});
