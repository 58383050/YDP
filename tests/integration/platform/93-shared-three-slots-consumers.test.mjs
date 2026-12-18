// seq 93（G-CAND-99）：封面、高清预览、正式原图三类生产消费方都进入同一个共享图片池，
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { recordingPool } from './_pool-recorder.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('93 三类生产消费方共用同一池实例并标识批量图片', async () => {
  const pool = recordingPool();
  const session = () => ({ cookies: 'cookie-u1', accountUid: 'u1' });
  const clients = () => ({
    fetchIllustPages: async () => ({ ok: true, pages: [{ coverUrl: 'https://fixture.invalid/a.png' }] }),
    fetchPosts: async () => ({ ok: false, outcome: 'http_403' }),
  });

  const cover = createCoverFetcher({ fetchRemote: async () => ({ status: 403, headers: {} }),
    priority: { pick: () => 'P' }, clients, session, readBytes: () => PNG, pool,
  });
  await cover.fetchCover({
    workId: 1, pageKey: null, relPath: null,
    versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
  }, 'background');

  const hd = createHdFetcher({
    factsOf: () => ({
      workId: 2, pageKey: null, relPath: null,
      versions: [{ source: 'P', sourcePid: '2', status: 'ok' }],
    }),
    priority: { pick: () => 'P' }, clients, session, readBytes: () => PNG, pool,
  });
  await hd.fetchPrefetch({ workId: 2 });

  const transfer = createHttpTransfer({
    pool,
    accountUidOf: () => 'u1',
    get: async () => ({ ok: true, status: 200, body: PNG, headers: { contentType: 'image/png' } }),
  });
  await transfer({ id: 1, url: 'https://i.pximg.net/a.png' });

  assert.deepEqual(pool.tasks.map((task) => task.category), ['detail', 'cover', 'original']);
  assert.deepEqual(pool.runs.map((task) => task.category), ['preview']);
  assert.equal(pool.tasks[0].kind, 'ajax');
  const all = [...pool.tasks.slice(1), ...pool.runs];
  assert.equal(all.every((task) => task.kind === 'image' && task.batch), true);
  assert.equal(all.every((task) => task.accountUid === 'u1'), true, '同账号共享池，不跨账号借用');
});
