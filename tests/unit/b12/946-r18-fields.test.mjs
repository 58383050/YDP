// B12 M3 r18 F-03：存在性/反查结果不留无消费字段，同一 P 名称只留一处表示。
import test from 'node:test';
import assert from 'node:assert/strict';

import { createArtistExistenceProbe } from '../../../src/server/identity/artist-existence.js';
import { pixivUserVerdict } from '../../../src/server/platform/pixiv-user-verdict.js';
import { resolveWorkArtist } from '../../../src/server/identity/work-artist.js';
import { createArtistRenameLookup } from '../../../src/server/identity/artist-rename-service.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';

const json = (body, status = 200) => ({ ok: true, status, errorKind: null, body: JSON.stringify(body), headers: {} });

test('946 r18 F-03 命名站点缺失结果不带 platform／name', async () => {
  const probe = createArtistExistenceProbe({
    originOf: () => 'https://y.test',
    httpGet: async () => json([]),
  }).probe;

  assert.deepEqual(await probe({ platform: 'Y', name: 'Missing' }), {
    verdict: 'absent',
    reason: 'empty_result',
  });
});

test('946 r18 F-03 命名站点存在结果只带消费方读取的名字与记录 ID', async () => {
  const probe = createArtistExistenceProbe({
    originOf: () => 'https://y.test',
    httpGet: async () => json([{ id: 55774, name: '$ami' }]),
  }).probe;

  assert.deepEqual(await probe({ platform: 'Y', name: '$ami' }), {
    verdict: 'present',
    reason: 'exact_name',
    name: '$ami',
    // 改名闸用记录 ID 核对本画师已绑定 UID；同名的另一 UID 不得进入选名。
    id: '55774',
  });
});

test('946 r18 F-03 pixiv 判定不产出无人读的 uid／id', () => {
  const base = { uid: '88', error: false, message: null, userId: '88', body: { userId: '88' }, headers: {} };
  assert.deepEqual(pixivUserVerdict({ ...base, status: 200 }), {
    verdict: 'present',
    reason: 'user_id_match',
  });
  assert.deepEqual(pixivUserVerdict({
    ...base,
    status: 404,
    error: true,
    message: 'User has left pixiv or the user ID does not exist.',
    body: [],
  }), { verdict: 'absent', reason: 'pixiv_missing_user' });
});

test('946 r18 F-03 P 反查只在观测里保存一次名字', async () => {
  const resolved = await resolveWorkArtist({
    source: 'P',
    workId: '101',
    clientFor: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
      fetchUser: async () => ({ ok: true, user: { uid: '88', name: 'Remembered' } }),
    }),
    egress: { kind: 'port', port: 7911 },
  });

  assert.deepEqual(resolved, {
    ok: true,
    accountUid: '88',
    strictObservation: { verdict: 'present', reason: 'user_id_match', name: 'Remembered' },
  });

  const lookup = createArtistRenameLookup({
    clientFor: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
      fetchUser: async () => ({ ok: true, user: { uid: '88', name: 'Remembered' } }),
    }),
    observations: new Map(),
  });
  assert.deepEqual(await lookup.resolveNames({ source: 'P', workId: '101', egress: { kind: 'port', port: 7911 } }), {
    ok: true,
    names: [],
    uid: '88',
    port: 7911,
    observation: { verdict: 'present', reason: 'user_id_match', name: 'Remembered' },
  });
});

test('946 r18 F-03 同一 P 账号的重复观测只产生一次改名', async () => {
  const renames = [];
  const job = createStartupArtistRename({
    identityRepo: { currentName: () => 'Old', nameSourceOrder: () => ['p'] },
    library: {
      repo: {
        listFolders: () => [{ artist_id: 1, rel_path: 'Old' }],
        listFiles: () => [101, 102].map((id) => ({ present: 1, rel_path: `Old/${id} p0.jpg` })),
      },
      renamer: {
        renameArtistFolderWithIdentity({ standardName }) {
          renames.push(standardName);
          return { ok: true };
        },
      },
    },
    exists: () => assert.fail('the strict P observation already confirms presence'),
    resolveNames: async () => ({
      ok: true, uid: '88', names: [], observation: { verdict: 'present', name: 'Remembered' },
    }),
  });
  assert.deepEqual(await job.run(), { renamed: 1, skipped: [] });
  assert.deepEqual(renames, ['Remembered']);
});
