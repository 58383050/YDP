// B12 M3 r15 F-02：对照候选逐个检查，同 UID 候选跳过并继续找下一个。
import test from 'node:test';
import assert from 'node:assert/strict';

import { createStartupArtistRenameWiring } from '../../../src/server/wiring/startup-artist-rename.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { openDatabase, migrate } from '../../../src/server/db.js';

const PIXIV_MISSING = 'User has left pixiv or the user ID does not exist.';

function granted(port) {
  return { hasEligible: true, wait: Promise.resolve({ port, release() {} }), cancel: () => false };
}

function reply(status, body) {
  return { ok: true, status, errorKind: null, body: JSON.stringify(body), headers: {} };
}

function fixture(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  db.prepare("UPDATE source_adapter SET target_domain = 'https://p.test' WHERE source = 'P'").run();
  t.after(() => db.close());
  const identityRepo = createIdentityRepository(db);
  const target = identityRepo.createArtist();
  const library = {
    state: { folder: 'Old' },
    repo: {
      listFolders: () => [{ artist_id: target, rel_path: 'Old' }],
      listFiles: () => [{ rel_path: '101 p0 Old.jpg', present: 1 }],
    },
    renamer: {
      renameArtistFolderWithIdentity: (request) => {
        request.applyIdentity?.();
        library.state.folder = request.standardName;
        return { ok: true, renamed: true };
      },
    },
  };
  const requests = [];
  const httpGet = async (url, options) => {
    const uid = decodeURIComponent(new URL(url).pathname.split('/').pop());
    requests.push({ uid, port: options?.egress?.port ?? null });
    if (uid === '99') return reply(200, { error: false, body: { userId: '99', name: 'ControlP' } });
    return reply(404, { error: true, message: PIXIV_MISSING, body: [] });
  };
  const job = createStartupArtistRenameWiring({
    db,
    identityRepo,
    attributionRepo: createAttributionRepository(db),
    library,
    clientFor: (source) => (source === 'P'
      ? {
          fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
          fetchUser: async () => ({ ok: false, outcome: 'user_missing', user: null }),
        }
      : null),
    pool: {
      existencePorts: () => [7911, 7912],
      acquire: (_task, options) => granted(options?.onlyPort ?? 7911),
    },
    publishPanel: () => {},
    httpGet,
    logger: () => {},
  });
  return { identityRepo, target, library, requests, job };
}

test('946 r15 F-02 同 UID 候选被跳过，库中独立对照 99 完成判定', async (t) => {
  const ctx = fixture(t);
  const same = ctx.identityRepo.createArtist();
  ctx.identityRepo.setSourceName(same, 'p', 'SameUid');
  ctx.identityRepo.addAccount({ artistId: same, platform: 'P', accountUid: '88' });
  const independent = ctx.identityRepo.createArtist();
  ctx.identityRepo.setSourceName(independent, 'p', 'ControlP');
  ctx.identityRepo.addAccount({ artistId: independent, platform: 'P', accountUid: '99' });

  const result = await ctx.job.run();

  assert.deepEqual(ctx.requests.map((item) => `${item.uid}@${item.port}`), [
    '88@7912',
    '99@7911',
  ]);
  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((skip) => skip.reason), ['artist_absent']);
  assert.equal(ctx.library.state.folder, 'Old');
});

test('946 r15 F-02 库中只有同 UID 候选时零对照请求并停在不确定', async (t) => {
  const ctx = fixture(t);
  const same = ctx.identityRepo.createArtist();
  ctx.identityRepo.setSourceName(same, 'p', 'SameUid');
  ctx.identityRepo.addAccount({ artistId: same, platform: 'P', accountUid: '88' });

  const result = await ctx.job.run();

  assert.deepEqual(ctx.requests, []);
  assert.deepEqual(result.skipped.map((skip) => skip.reason), ['artist_uncertain']);
  assert.equal(ctx.library.state.folder, 'Old');
});
