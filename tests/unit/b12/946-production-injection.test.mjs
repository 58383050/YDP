import test from 'node:test';
import assert from 'node:assert/strict';

import { startArtistRenameAtStartup } from '../../../src/server/wiring/artist-rename-startup.js';

test('946 生产同构函数注入下启动改名真正生效且请求带槽位端口', async () => {
  const identityRepo = {
    transaction: (fn) => fn(),
    currentSourceNames: () => ({}),
    nameSourceOrder: () => ['Y', 'D', 'P'],
    currentName: () => '旧名',
    setSourceName: () => {},
    setCurrentName: () => {},
  };
  const library = {
    repo: {
      listFolders: () => [{ artist_id: 1, rel_path: '旧名' }],
      listFiles: () => [{ rel_path: '144510338 p0 旧名.jpg', present: 1 }],
    },
    renamer: {
      renameArtistFolderOnce: () => ({ ok: true, renamed: true }),
      renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }),
    },
  };
  const calls = [];
  const pool = { acquire: () => ({ wait: Promise.resolve({ port: 7912, release() {} }) }) };
  const platformClient = (source) => ({
    fetchIllust: async (workId, options) => {
      calls.push({ source, workId, options });
      return { ok: true, illust: { sourceWorkId: '18026', artistName: '新名' } };
    },
    fetchUser: async (uid, options) => {
      calls.push({ source, uid, options });
      return { ok: true, user: { uid, name: '新名' } };
    },
  });

  const job = startArtistRenameAtStartup({
    identityRepo,
    library,
    clients: platformClient,
    pool,
    probe: async () => ({ verdict: 'present' }),
    control: async () => ({ verdict: 'present' }),
    findControls: () => [{ platform: 'P', uid: '900', name: 'Control' }],
    markUnavailable: () => {},
    publish: () => {},
    observations: new Map(),
  });
  const result = await job.run();

  assert.deepEqual(result, { renamed: 1, skipped: [] });
  assert.deepEqual(calls[0].options.egress, { kind: 'port', port: 7912 });
});

test('946 生产已判定画师不存在或不确定时保留原名，本轮跳过', async () => {
  const states = [];
  const identityRepo = {
    transaction: (fn) => fn(),
    nameSourceOrder: () => ['Y', 'D', 'P'],
    currentName: () => '旧名',
    setSourceName: () => states.push('source'),
    setCurrentName: () => states.push('current'),
  };
  const library = {
    repo: {
      listFolders: () => [{ artist_id: 1, rel_path: '旧名' }],
      listFiles: () => [{ rel_path: 'yande.re 144510338 p0 旧名.jpg', present: 1 }],
    },
    renamer: { renameArtistFolderOnce: () => ({ ok: true, renamed: true }) },
  };
  const platformClient = () => ({
    fetchPostTags: async () => ({ ok: true, tags: { 新名: 'artist' } }),
  });
  const pool = { acquire: () => ({ wait: Promise.resolve({ port: 7912, release() {} }) }) };

  const absent = startArtistRenameAtStartup({
    identityRepo,
    library,
    clients: platformClient,
    pool,
    publish: () => {},
    findControls: () => [{ platform: 'Y', name: 'ControlY' }],
    markUnavailable: () => {},
    control: async () => ({ verdict: 'present', reason: 'exact_name' }),
    probe: async () => ({ verdict: 'absent', reason: 'confirmed' }),
    observations: new Map(),
  });
  assert.deepEqual(await absent.run(), { renamed: 0, skipped: [{ artistId: 1, from: '旧名', reason: 'artist_absent' }] });
  assert.deepEqual(states, []);

  const uncertain = startArtistRenameAtStartup({
    identityRepo,
    library,
    clients: platformClient,
    pool,
    publish: () => {},
    findControls: () => [{ platform: 'Y', name: 'ControlY' }],
    markUnavailable: () => {},
    control: async () => ({ verdict: 'present', reason: 'exact_name' }),
    probe: async () => ({ verdict: 'uncertain', reason: 'port_not_conclusive' }),
    observations: new Map(),
  });
  assert.deepEqual(await uncertain.run(), {
    renamed: 0,
    skipped: [{ artistId: 1, from: '旧名', reason: 'artist_uncertain' }],
  });
  assert.deepEqual(states, []);
});
