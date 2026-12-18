// seq 92（G-CAND-98）：元数据 Ajax、后台封面、高清预览、正式原图四类都经同一端口池；
// 详情可用尽全部 8 个合格口（不受普通 4 备口限制）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { recordingPool } from './_pool-recorder.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('92 四类流量都调用同一端口池；详情通道用尽 8 口', async () => {
  const pool = recordingPool();
  const session = () => ({ cookies: 'cookie-u1', accountUid: 'u1' });
  const clients = () => ({
    fetchIllustPages: async () => ({ ok: true, pages: [{ coverUrl: 'https://fixture.invalid/a.png' }] }),
    fetchPosts: async () => ({ ok: false, outcome: 'http_403' }),
  });

  const cover = createCoverFetcher({ fetchRemote: async () => ({ status: 403, headers: {} }),
    priority: { pick: () => 'P' },
    clients,
    session,
    readBytes: () => PNG,
    pool,
  });
  await cover.fetchCover({
    workId: 1, pageKey: null, relPath: null,
    versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
  }, 'preview');

  const hd = createHdFetcher({
    factsOf: () => ({
      workId: 2, pageKey: null, relPath: null,
      versions: [{ source: 'P', sourcePid: '2', status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients,
    session,
    readBytes: () => PNG,
    pool,
  });
  await hd.fetchPrefetch({ workId: 2 });

  const transfer = createHttpTransfer({
    pool,
    accountUidOf: () => 'u1',
    get: async () => ({ ok: true, status: 200, body: PNG, headers: { contentType: 'image/png' } }),
  });
  await transfer({ id: 1, url: 'https://i.pximg.net/a.png' });

  const records = createRecordFetcher({
    clients: () => ({
      origin: 'https://www.pixiv.net',
      fetchProfileAll: async () => ({ ok: true, illustIds: [7] }),
      fetchIllustPages: async () => ({ ok: true, pages: [{ width: 10, height: 20, originUrl: 'https://i.pximg.net/7.png' }] }),
    }),
    pool,
  });
  await records.fetchAccountRecords('P', '777', 'u1');

  assert.deepEqual(pool.tasks.filter((task) => task.kind === 'image').map((task) => [task.kind, task.category, task.tier]), [
    ['image', 'cover', 'preview'],
    ['image', 'original', 'download'],
  ]);
  assert.deepEqual(pool.runs.map((task) => [task.kind, task.category]), [
    ['image', 'preview'],
    ['ajax', 'catalog'],
    ['ajax', 'detail'],
  ]);

  const detail = createDetailChannel({ pool });
  const result = await detail.run({ accountUid: 'u1' }, async (egress, port) => {
    assert.equal(egress.kind, 'port');
    return port === 7918 ? { ok: true } : { ok: false, outcome: 'connection' };
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.tried, [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918]);
  assert.deepEqual(
    pool.tasks.filter((task) => task.kind === 'ajax').map((task) => [task.category, task.tier]),
    [['detail', 'preview'], ...Array.from({ length: 8 }, () => ['detail', 'detail'])],
    '详情元数据经同一 Ajax 准入边界逐口申请',
  );
});
