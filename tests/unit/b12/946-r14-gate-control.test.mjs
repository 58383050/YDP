// B12 M3 r14：无闸一律 no_gate；P 对照必须独立于目标 UID。
import test from 'node:test';
import assert from 'node:assert/strict';

import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';
import { createStartupArtistRenameWiring } from '../../../src/server/wiring/startup-artist-rename.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { openDatabase, migrate } from '../../../src/server/db.js';

const PIXIV_MISSING = 'User has left pixiv or the user ID does not exist.';

function renameContext({ file, name = 'Old' }) {
  const state = { name, folder: name, writes: [] };
  const repo = {
    transaction: (fn) => fn(),
    nameSourceOrder: () => ['Y', 'D', 'P'],
    currentSourceNames: () => ({}),
    currentName: () => state.name,
    setSourceName: (_artistId, source, value) => {
      state.writes.push({ source, value });
      state.name = value;
    },
    setCurrentName: (_artistId, value) => {
      state.writes.push({ current: value });
      state.name = value;
    },
    listArtists: () => [{ id: 1 }],
    listAccounts: () => [],
  };
  const library = {
    repo: {
      listFolders: () => [{ artist_id: 1, rel_path: state.folder }],
      listFiles: () => [{ rel_path: file, present: 1 }],
    },
    renamer: {
      renameArtistFolderWithIdentity: (request) => {
        request.applyIdentity?.();
        state.folder = request.standardName;
        return { ok: true, renamed: true };
      },
    },
  };
  return { state, repo, library };
}

function granted(port) {
  return { hasEligible: true, wait: Promise.resolve({ port, release() {} }), cancel: () => false };
}

function reply(status, body) {
  return { ok: true, status, errorKind: null, body: JSON.stringify(body), headers: {} };
}

test('946 r14 W-01 未注入闸时 Y/D/P 一律 no_gate 且不改名', async () => {
  const cases = [
    {
      platform: 'P',
      file: '101 p0 Old.jpg',
      resolved: {
        ok: true,
        names: [{ source: 'P', name: 'NewP' }],
        uid: '88',
        port: 7911,
        observation: { verdict: 'present', reason: 'user_id_match', name: 'NewP' },
      },
    },
    {
      platform: 'Y',
      file: 'yande.re 201 Old.jpg',
      resolved: { ok: true, names: [{ source: 'Y', name: 'NewY' }], port: 7911 },
    },
    {
      platform: 'D',
      file: 'D_301 Old.jpg',
      resolved: { ok: true, names: [{ source: 'D', name: 'NewD' }], port: 7911 },
    },
  ];
  for (const item of cases) {
    const ctx = renameContext({ file: item.file });
    const job = createStartupArtistRename({
      markUnavailable: () => {},
      identityRepo: ctx.repo,
      library: ctx.library,
      resolveNames: async () => item.resolved,
    });
    const result = await job.run();
    assert.equal(result.renamed, 0, item.platform);
    assert.deepEqual(result.skipped.map((skip) => skip.reason), ['artist_uncertain'], item.platform);
    assert.equal(ctx.state.folder, 'Old', item.platform);
    assert.deepEqual(ctx.state.writes, [], item.platform);
  }
});

test('946 r14 W-01 注入闸后 P 已判定 present 不重复发闸请求', async () => {
  const ctx = renameContext({ file: '101 p0 Old.jpg' });
  let gateCalls = 0;
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.repo,
    library: ctx.library,
    resolveNames: async () => ({
      ok: true,
      names: [{ source: 'P', name: 'NewP' }],
      uid: '88',
      port: 7911,
      observation: { verdict: 'present', reason: 'user_id_match', name: 'NewP' },
    }),
    exists: async () => {
      gateCalls += 1;
      return { verdict: 'present' };
    },
  });
  const result = await job.run();
  assert.equal(result.renamed, 1);
  assert.equal(ctx.state.folder, 'NewP');
  assert.equal(gateCalls, 0);
});

function controlFixture(t) {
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
      renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }),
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
  return { db, identityRepo, target, library, requests, job };
}

test('946 r14 F-06 P 对照请求取对照画师自身 UID 99', async (t) => {
  const ctx = controlFixture(t);
  const control = ctx.identityRepo.createArtist();
  ctx.identityRepo.setSourceName(control, 'p', 'ControlP');
  ctx.identityRepo.addAccount({ artistId: control, platform: 'P', accountUid: '99' });

  const result = await ctx.job.run();

  assert.deepEqual(ctx.requests.map((item) => item.uid), ['88', '99']);
  assert.equal(ctx.requests[1].port, 7911);
  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((skip) => skip.reason), ['artist_absent']);
  assert.equal(ctx.library.state.folder, 'Old');
});

test('946 r14 F-06 对照 UID 与目标相同则不当作对照、零对照请求', async (t) => {
  const ctx = controlFixture(t);
  const same = ctx.identityRepo.createArtist();
  ctx.identityRepo.setSourceName(same, 'p', 'ControlP');
  ctx.identityRepo.addAccount({ artistId: same, platform: 'P', accountUid: '88' });

  const result = await ctx.job.run();

  assert.deepEqual(ctx.requests, []);
  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((skip) => skip.reason), ['artist_uncertain']);
  assert.equal(ctx.library.state.folder, 'Old');
});

test('946 r14 F-06 库中只有目标账号时对照零请求并停在不确定', async (t) => {
  const ctx = controlFixture(t);
  ctx.identityRepo.addAccount({ artistId: ctx.target, platform: 'P', accountUid: '88' });

  const result = await ctx.job.run();

  assert.deepEqual(ctx.requests, []);
  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((skip) => skip.reason), ['artist_uncertain']);
  assert.equal(ctx.library.state.folder, 'Old');
});
