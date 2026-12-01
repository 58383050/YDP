import test from 'node:test';
import assert from 'node:assert/strict';

import { startArtistRenameAtStartup } from '../../../src/server/wiring/artist-rename-startup.js';
import { createArtistExistenceWiring } from '../../../src/server/wiring/artist-existence-control.js';

function cancelledError() {
  const err = new Error('cancelled');
  err.code = 'cancelled';
  return err;
}

// 端口池 acquire 的真实失败语义：槽位未授予（hasEligible=false）时 cancel() 会 reject wait。
function unavailableHandle() {
  let reject;
  const wait = new Promise((_, fail) => { reject = fail; });
  return {
    hasEligible: false,
    wait,
    cancel() {
      reject(cancelledError());
      return true;
    },
  };
}

function grantedHandle(port = 7911) {
  return {
    hasEligible: true,
    wait: Promise.resolve({ port, release() {} }),
    cancel: () => false,
  };
}

function existenceWiring({ acquireExistencePort, findControls, onRequest = () => {} }) {
  return createArtistExistenceWiring({
    originOf: () => 'https://example.test',
    httpGet: async (url, options) => {
      onRequest({ url, egress: options?.egress });
      const name = new URL(url).searchParams.get('name');
      const rows = name ? [{ id: 7, name }] : [];
      return { ok: true, status: 200, errorKind: null, body: JSON.stringify(rows), headers: {} };
    },
    findControls,
    acquireExistencePort,
    observations: new Map(),
  });
}

test('946 r11 F-03 无可授予口时取槽失败落 uncertain(no_port)，不抛 cancelled 也不发请求', async () => {
  const requests = [];
  const wiring = existenceWiring({
    acquireExistencePort: () => unavailableHandle(),
    onRequest: (item) => requests.push(item),
  });

  assert.deepEqual(await wiring.probe({ platform: 'Y', name: 'gone' }), {
    verdict: 'uncertain',
    reason: 'no_port',
  });
  assert.deepEqual(await wiring.control({ platform: 'Y', name: 'ctl' }), {
    verdict: 'uncertain',
    reason: 'no_port',
  });
  assert.deepEqual(requests, []);
});

test('946 r11 F-03 取槽被取消（wait 已拒绝）同样落 uncertain(no_port)', async () => {
  const wiring = existenceWiring({
    acquireExistencePort: () => ({
      hasEligible: true,
      wait: Promise.reject(cancelledError()),
      cancel: () => false,
    }),
  });

  assert.deepEqual(await wiring.probe({ platform: 'Y', name: 'gone' }), {
    verdict: 'uncertain',
    reason: 'no_port',
  });
});

test('946 r11 F-03 存在性取槽失败保留原名、跳过该画师，后续画师继续改名', async () => {
  const names = { 1: 'Old', 2: 'Second' };
  const sourceNames = { 1: { p: 'Old', y: 'OldY' }, 2: { y: 'Second', p: 'SecondP' } };
  const publishes = [];
  const renames = [];
  let acquires = 0;

  const identityRepo = {
    transaction: (fn) => fn(),
    nameSourceOrder: () => ['Y', 'D', 'P'],
    currentSourceNames: (artistId) => sourceNames[artistId] ?? {},
    currentName: (artistId) => names[artistId],
    setSourceName: (artistId, source, name) => {
      sourceNames[artistId] = { ...sourceNames[artistId], [source]: name };
    },
    setCurrentName: (artistId, name) => { names[artistId] = name; },
    listArtists: () => [{ id: 1 }, { id: 2 }],
    listAccounts: (artistId) => (artistId === 2 ? [{ platform: 'P', account_uid: '900' }] : []),
  };
  const library = {
    repo: {
      listFolders: () => [{ artist_id: 1, rel_path: 'Old' }, { artist_id: 2, rel_path: 'Second' }],
      listFiles: (artistId) => (artistId === 1
        ? [{ rel_path: '101 p0 Old.jpg', present: 1 }]
        : [{ rel_path: 'yande.re 201 Second.jpg', present: 1 }]),
    },
    renamer: {
      renameArtistFolderWithIdentity: (request) => {
        renames.push(request);
        request.applyIdentity?.();
        return { ok: true, renamed: true };
      },
    },
  };
  const acquire = () => {
    acquires += 1;
    return acquires === 2 ? unavailableHandle() : grantedHandle();
  };
  const findControls = (target, excludeArtistId) => {
    const platform = target?.platform;
    const key = String(platform ?? '').toLowerCase();
    const candidates = [];
    for (const artist of identityRepo.listArtists()) {
      if (artist.id === excludeArtistId) continue;
      const name = sourceNames[artist.id]?.[key];
      if (!name) continue;
      if (platform === 'P') {
        const account = identityRepo.listAccounts(artist.id).find((item) => item.platform === 'P');
        if (!account?.account_uid) continue;
        candidates.push({ platform, uid: account.account_uid, name });
        continue;
      }
      candidates.push({ platform, name });
    }
    return candidates;
  };
  const existence = existenceWiring({ acquireExistencePort: acquire, findControls });

  const job = startArtistRenameAtStartup({
    markUnavailable: () => {},
    identityRepo,
    library,
    clients: (source) => (source === 'P'
      ? {
          fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
          fetchUser: async () => ({ ok: false, outcome: 'user_missing', user: null }),
        }
      : { fetchPostTags: async () => ({ ok: true, tags: { SecondNew: 'artist' } }) }),
    pool: { existencePorts: () => [7911], acquire },
    publish: (event) => publishes.push(event),
    ...existence,
    observations: new Map(),
  });

  const result = await job.run();

  assert.equal(result.renamed, 1);
  assert.deepEqual(result.skipped, [{ artistId: 1, from: 'Old', reason: 'artist_uncertain' }]);
  assert.equal(names[1], 'Old');
  assert.equal(sourceNames[1].p, 'Old');
  assert.equal(names[2], 'SecondNew');
  assert.deepEqual(renames.map((request) => request.artistId), [2]);
  assert.deepEqual(publishes.map((event) => event.artistId), [2]);
});

test('946 r11 F-03 名字反查取槽被取消同样落 no_port，保留原名且不广播', async () => {
  const state = { name: 'Old', folder: 'Old' };
  const publishes = [];
  const job = startArtistRenameAtStartup({
    markUnavailable: () => {},
    identityRepo: {
      transaction: (fn) => fn(),
      nameSourceOrder: () => ['Y', 'D', 'P'],
      currentSourceNames: () => ({}),
      currentName: () => state.name,
      setSourceName: () => {},
      setCurrentName: () => {},
      listArtists: () => [{ id: 1 }],
      listAccounts: () => [],
    },
    library: {
      repo: {
        listFolders: () => [{ artist_id: 1, rel_path: state.folder }],
        listFiles: () => [{ rel_path: '101 p0 Old.jpg', present: 1 }],
      },
      renamer: { renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }) },
    },
    clients: () => ({ fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }) }),
    pool: {
      existencePorts: () => [],
      acquire: () => ({
        hasEligible: true,
        wait: Promise.reject(cancelledError()),
        cancel: () => false,
      }),
    },
    publish: (event) => publishes.push(event),
    observations: new Map(),
    probe: async () => ({ verdict: 'present' }),
    control: async () => ({ verdict: 'present' }),
    findControls: () => [{ platform: 'P', name: 'ControlP', uid: '900' }],
  });

  const result = await job.run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped, [{ artistId: 1, from: 'Old', reason: 'no_port' }]);
  assert.equal(state.name, 'Old');
  assert.equal(state.folder, 'Old');
  assert.deepEqual(publishes, []);
});

test('946 r11 F-03 仅一个画师时存在性取槽失败 renamed=0、reason 为不确定类', async () => {
  const state = { name: 'Old', folder: 'Old' };
  const publishes = [];
  let acquires = 0;
  const acquire = () => {
    acquires += 1;
    return acquires === 2 ? unavailableHandle() : grantedHandle();
  };
  const findControls = (target, excludeArtistId) => (target?.platform === 'P' && excludeArtistId === 1
    ? [{ platform: 'P', uid: '900', name: 'ControlP' }]
    : []);
  const existence = existenceWiring({ acquireExistencePort: acquire, findControls });
  const job = startArtistRenameAtStartup({
    markUnavailable: () => {},
    identityRepo: {
      transaction: (fn) => fn(),
      nameSourceOrder: () => ['Y', 'D', 'P'],
      currentSourceNames: () => ({}),
      currentName: () => state.name,
      setSourceName: () => {},
      setCurrentName: () => {},
      listArtists: () => [{ id: 1 }, { id: 2 }],
      listAccounts: () => [],
    },
    library: {
      repo: {
        listFolders: () => [{ artist_id: 1, rel_path: state.folder }],
        listFiles: () => [{ rel_path: '101 p0 Old.jpg', present: 1 }],
      },
      renamer: { renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }) },
    },
    clients: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
      fetchUser: async () => ({ ok: false, outcome: 'user_missing', user: null }),
    }),
    pool: { existencePorts: () => [7911], acquire },
    publish: (event) => publishes.push(event),
    ...existence,
    observations: new Map(),
  });

  const result = await job.run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped, [{ artistId: 1, from: 'Old', reason: 'artist_uncertain' }]);
  assert.equal(state.name, 'Old');
  assert.equal(state.folder, 'Old');
  assert.deepEqual(publishes, []);
});

test('946 r11 W-04 真实装配下名字反查抛错落 temporary，保留原名不广播且后续画师继续', async () => {
  const state = { 1: { name: 'Old', folder: 'Old' }, 2: { name: 'Second', folder: 'Second' } };
  const sourceNames = { 1: {}, 2: {} };
  const publishes = [];
  const renames = [];
  const identityRepo = {
    transaction: (fn) => fn(),
    nameSourceOrder: () => ['Y', 'D', 'P'],
    currentSourceNames: (artistId) => sourceNames[artistId] ?? {},
    currentName: (artistId) => state[artistId].name,
    setSourceName: (artistId, source, name) => {
      sourceNames[artistId] = { ...sourceNames[artistId], [source]: name };
    },
    setCurrentName: (artistId, name) => { state[artistId].name = name; },
    listArtists: () => [{ id: 1 }, { id: 2 }],
    listAccounts: () => [],
  };
  const library = {
    repo: {
      listFolders: () => [
        { artist_id: 1, rel_path: state[1].folder },
        { artist_id: 2, rel_path: state[2].folder },
      ],
      listFiles: (artistId) => [
        { rel_path: artistId === 1 ? 'yande.re 201 Old.jpg' : 'yande.re 202 Second.jpg', present: 1 },
      ],
    },
    renamer: {
      renameArtistFolderWithIdentity: (request) => {
        renames.push(request);
        request.applyIdentity?.();
        state[request.artistId].folder = request.standardName;
        return { ok: true, renamed: true };
      },
    },
  };
  // 真实装配：反查经 createArtistRenameLookup → clientFor(source) 注入的适配器公开面。
  // 让适配器对画师 1 的作品直接抛错，即 resolveNames 抛错；画师 2 照常返回。
  const clients = () => ({
    fetchPostTags: async ({ id }) => {
      if (id === '201') throw new Error('adapter exploded');
      return { ok: true, tags: { SecondNew: 'artist' } };
    },
  });
  const job = startArtistRenameAtStartup({
    identityRepo,
    library,
    clients,
    pool: { existencePorts: () => [7911], acquire: () => grantedHandle() },
    probe: async () => ({ verdict: 'present' }),
    control: async () => ({ verdict: 'present' }),
    findControls: () => [{ platform: 'Y', name: 'ControlY' }],
    markUnavailable: () => {},
    publish: (event) => publishes.push(event),
    observations: new Map(),
  });

  const result = await job.run();

  assert.equal(result.renamed, 1);
  assert.deepEqual(result.skipped, [{ artistId: 1, from: 'Old', reason: 'temporary' }]);
  assert.equal(state[1].name, 'Old');
  assert.equal(state[1].folder, 'Old');
  assert.equal(state[2].name, 'SecondNew');
  assert.deepEqual(renames.map((request) => request.artistId), [2]);
  assert.deepEqual(publishes.map((event) => event.artistId), [2]);
});
