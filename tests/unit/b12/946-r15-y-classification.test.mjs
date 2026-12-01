// B12 M3 r15 F-03：Y 一律读分类表；分类表两名及以上 artist 即不确定。
import test from 'node:test';
import assert from 'node:assert/strict';

import { resolveWorkArtist } from '../../../src/server/identity/work-artist.js';

function client(calls, { posts, classified }) {
  return {
    fetchPosts: async (...args) => {
      calls.push(['posts', ...args]);
      return posts;
    },
    fetchPostTags: async (...args) => {
      calls.push(['tags', ...args]);
      return classified;
    },
  };
}

test('946 r15 F-03 普通详情带 artist 前缀也必须走分类查询，分类失败即不可判', async () => {
  const calls = [];
  const clientFor = () => client(calls, {
    posts: { ok: true, works: [{ artistTag: 'FromDetail' }] },
    classified: { ok: false, outcome: 'read_failed', tags: {} },
  });

  const result = await resolveWorkArtist({ source: 'Y', workId: '201', clientFor });

  assert.equal(result.ok, false);
  assert.deepEqual(calls.map(([kind]) => kind), ['tags']);
  assert.equal(calls[0][1].id, '201');
});

test('946 r15 F-03 分类表两个 artist 判不确定，单条仍取该名', async () => {
  const two = await resolveWorkArtist({
    source: 'Y',
    workId: '201',
    clientFor: () => client([], {
      posts: { ok: true, works: [] },
      classified: { ok: true, tags: { FirstArtist: 'artist', SecondArtist: 'artist' } },
    }),
  });
  assert.equal(two.ok, false);
  assert.equal(two.reason, 'artist_uncertain');

  const one = await resolveWorkArtist({
    source: 'Y',
    workId: '201',
    clientFor: () => client([], {
      posts: { ok: true, works: [] },
      classified: { ok: true, tags: { Only: 'artist', scenery: 'general' } },
    }),
  });
  assert.deepEqual({ ok: one.ok, name: one.name }, { ok: true, name: 'Only' });
});

test('946 r15 F-03 分类表无 artist 条目时不产名字', async () => {
  const result = await resolveWorkArtist({
    source: 'Y',
    workId: '201',
    clientFor: () => client([], {
      posts: { ok: true, works: [] },
      classified: { ok: true, tags: { scenery: 'general' } },
    }),
  });
  assert.equal(result.ok, false);
  assert.equal('name' in result, false);
});
