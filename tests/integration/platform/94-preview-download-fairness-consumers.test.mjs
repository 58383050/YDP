// seq 94（G-CAND-100）：前台预览优先、正式下载有持续公平机会；当前详情直通不占普通槽；
// 生产消费方的层级映射必须正确（preview/download/background）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { FULL, granted, image } from '../../unit/platform/port-pool-helpers.js';
import { recordingPool } from './_pool-recorder.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('94 生产消费方层级：封面可预览/后台、普通预取优先于可见封面、正式下载 download', async () => {
  const pool = recordingPool();
  const session = () => ({ cookies: 'cookie-u1', accountUid: 'u1' });
  const clients = () => ({
    fetchIllustPages: async () => ({ ok: true, pages: [{ coverUrl: 'https://fixture.invalid/a.png' }] }),
    fetchPosts: async () => ({ ok: false, outcome: 'http_403' }),
  });
  const cover = createCoverFetcher({ fetchRemote: async () => ({ status: 403, headers: {} }), priority: { pick: () => 'P' }, clients, session, readBytes: () => PNG, pool });
  const facts = {
    workId: 1, pageKey: null, relPath: null,
    versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
  };
  await cover.fetchCover(facts, 'preview');
  await cover.fetchCover(facts, 'background');
  const hd = createHdFetcher({
    factsOf: () => facts,
    priority: { pick: () => 'P' }, clients, session, readBytes: () => PNG, pool,
  });
  await hd.fetchPrefetch({ workId: 1 });
  const transfer = createHttpTransfer({
    pool,
    accountUidOf: () => 'u1',
    get: async () => ({ ok: true, status: 200, body: PNG, headers: { contentType: 'image/png' } }),
  });
  await transfer({ id: 1, url: 'https://i.pximg.net/a.png' });
  assert.deepEqual(pool.tasks.map((task) => task.tier), ['preview', 'preview', 'background', 'background', 'download']);
  assert.equal(pool.runs[0].tier, 'prefetch');
});

test('94 真实池仲裁：预览先拿新释放槽，下载随后获得，不被无限期饿死', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const fill = [];
  for (let i = 0; i < 3; i += 1) fill.push(await granted(pool.acquire(image())));
  const download = pool.acquire(image({ category: 'original', tier: 'download' }));
  const preview = pool.acquire(image({ category: 'preview', tier: 'preview' }));
  fill[0].release();
  const previewGrant = await preview.wait;
  assert.equal(previewGrant.port, 7911);
  previewGrant.release();
  const downloadGrant = await download.wait;
  assert.equal(downloadGrant.port, 7911, '预览收口后下载继续执行');
  downloadGrant.release();
  fill[1].release();
  fill[2].release();
});
