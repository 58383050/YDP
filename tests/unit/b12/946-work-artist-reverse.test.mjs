import test from 'node:test';
import assert from 'node:assert/strict';

import { resolveWorkArtist } from '../../../src/server/identity/work-artist.js';

test('946 P 作品号经 /ajax/illust/<pid> 取当前画师名', async () => {
  const calls = [];
  const resolved = await resolveWorkArtist({
    source: 'P',
    workId: '144510338',
    clientFor: (source) => (source === 'P'
      ? {
          fetchIllust: async (id, options) => {
            calls.push({ id, options });
            return { ok: true, outcome: 'ok', illust: { sourceWorkId: '18026', sourcePid: '144510338' } };
          },
          fetchUser: async (uid, options) => {
            calls.push({ uid, options });
            return { ok: true, outcome: 'ok', user: { uid, name: 'NewGood' } };
          },
        }
      : null),
    egress: { kind: 'port', port: 7912 },
  });
  assert.deepEqual(resolved, {
    ok: true,
    accountUid: '18026',
    strictObservation: { verdict: 'present', reason: 'user_id_match', name: 'NewGood' },
  });
  assert.deepEqual(calls.map((call) => call.id ?? call.uid), ['144510338', '18026']);
  assert.deepEqual(calls[0].options.egress, { kind: 'port', port: 7912 });
});

test('946 P 缺 fetchUser 时不得以作品内嵌名充当判定', async () => {
  const resolved = await resolveWorkArtist({
    source: 'P',
    workId: '144510338',
    clientFor: () => ({
      fetchIllust: async () => ({
        ok: true, illust: { sourceWorkId: '18026', artistName: 'EmbeddedName' },
      }),
    }),
  });
  assert.equal(resolved.ok, true);
  assert.equal('name' in resolved, false);
  assert.deepEqual(resolved.strictObservation, {
    verdict: 'uncertain', reason: 'strict_check_unavailable',
  });
});

test('946 Y 作品号经分类查询（api_version=2&include_tags=1）取画师标签', async () => {
  const resolved = await resolveWorkArtist({
    source: 'Y',
    workId: '777',
    clientFor: (source) => (source === 'Y'
      ? {
          fetchPostTags: async ({ id, egress }) => {
            assert.equal(id, '777');
            assert.deepEqual(egress, { kind: 'port', port: 7914 });
            return { ok: true, outcome: 'ok', tags: { $ami: 'artist', '1girl': 'general', scenery: 'general' } };
          },
        }
      : null),
    egress: { kind: 'port', port: 7914 },
  });
  assert.equal(resolved.ok, true);
  assert.equal(resolved.name, '$ami');
  assert.equal('accountUid' in resolved, false);
});

test('946 D 作品号经 /posts/<did>.json 取 tag_string_artist', async () => {
  const resolved = await resolveWorkArtist({
    source: 'D',
    workId: '888',
    clientFor: (source) => (source === 'D'
      ? {
          fetchPost: async (id, options) => {
            assert.equal(id, '888');
            assert.deepEqual(options.egress, { kind: 'port', port: 7913 });
            return { ok: true, outcome: 'ok', work: { sourcePid: '888', artistTag: 'artist_a' } };
          },
        }
      : null),
    egress: { kind: 'port', port: 7913 },
  });
  assert.equal(resolved.ok, true);
  assert.equal(resolved.name, 'artist_a');
});

test('946 反查请求失败保留原名，不进入改名判定', async () => {
  const resolved = await resolveWorkArtist({
    source: 'Y',
    workId: '999',
    clientFor: (source) => (source === 'Y'
      ? { fetchPostTags: async () => ({ ok: false, outcome: 'http_403', tags: {} }) }
      : null),
  });
  assert.deepEqual(resolved, { ok: false, reason: 'temporary' });
});

test('946 反查失败不向无消费方泄露 outcome，空作品结果不造假 outcome', async () => {
  const missingClient = await resolveWorkArtist({
    source: 'Y',
    workId: '1001',
    clientFor: () => null,
  });
  assert.equal('outcome' in missingClient, false);

  const failedClient = await resolveWorkArtist({
    source: 'Y',
    workId: '1003',
    clientFor: () => ({ fetchPostTags: async () => ({ ok: false, outcome: 'http_404', tags: {} }) }),
  });
  assert.equal('outcome' in failedClient, false);

  const emptyTags = await resolveWorkArtist({
    source: 'Y',
    workId: '1002',
    clientFor: () => ({ fetchPostTags: async () => ({ ok: true, tags: {} }) }),
  });
  assert.equal('outcome' in emptyTags, false);
});
