// B07 M3 seq 503：localOnly=1 只读既有缓存，绝不生成或远程取图；有无缩略图不改变缺图判定。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { createMissingList } from '../../../src/server/restore/missing.js';
import { createRestoreRoutes, coverThumbnailVariantsOf } from '../../../src/server/restore/routes.js';
import { call, startServer } from '../library/_fixture.js';

function cacheAt(t) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-cover-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  return { cache: createCoverCache({ dataDir }), dir: dataDir };
}

function emptyCoverCache(t) {
  return cacheAt(t).cache;
}

function coverCache(t) {
  const cache = emptyCoverCache(t);
  cache.write({ workId: 1, artistId: 7, contentType: 'image/webp', bytes: Buffer.from([9, 8, 7]) });
  cache.write({ workId: 3, artistId: 7, contentType: 'image/webp', bytes: Buffer.from([1]) });
  return cache;
}

test('503 localOnly=1 命中返回缓存字节；未命中 404；两种情况都不调用生成器', async (t) => {
  let generated = 0;
  const generator = {
    getCover: async () => {
      generated += 1;
      return { ok: false, reason: 'cover_unavailable' };
    },
  };
  const base = await startServer(t, createCoverRoutes({ generator, viewItemsOf: () => [], cache: coverCache(t) }));

  const hit = await fetch(`${base}/api/cover/1?localOnly=1`);
  assert.equal(hit.status, 200);
  assert.deepEqual([...new Uint8Array(await hit.arrayBuffer())], [9, 8, 7]);
  assert.equal((await call(base, '/api/cover/2?localOnly=1')).status, 404);
  assert.equal((await call(base, '/api/cover/1?localOnly=1&pageKey=p1')).status, 404, '不借其他页的图');
  assert.equal(generated, 0);
});

test('503 清单项带画师名与可读缓存变体；已下载作品不因缺图判定变化', async (t) => {
  const cache = coverCache(t);
  const cardOf = (workId, downloadState) => ({
    workId, pageKey: null, artistId: 7, owned: null, relPath: null, downloadState,
    sources: [{ source: 'Y', sourcePid: String(workId), originUrl: null }],
  });
  const missing = createMissingList({
    artistIdsOf: () => [7],
    cardsOf: () => [cardOf(1, 'none'), cardOf(2, 'none'), cardOf(3, 'downloaded')],
  });
  const base = await startServer(t, createRestoreRoutes({
    missing,
    service: {},
    pending: {},
    artistNameOf: (artistId) => (artistId === 7 ? 'alice' : null),
    thumbnailVariantsOf: coverThumbnailVariantsOf(cache),
  }));

  const { body } = await call(base, '/api/restore/missing');

  assert.deepEqual(
    body.items.map((i) => [i.workId, i.artistName, i.thumbnailVariants.map((c) => c.variant), i.recorded]),
    [[1, 'alice', ['sample'], false], [2, 'alice', [], false]],
  );
});

// 532 起瀑布流默认写入 thumb 变体；补回清单必须报告同一可读变体，卡片再按该变体只读取出。
test('503 补回清单报告瀑布流默认 thumb 变体，卡片同一参数只读命中', async (t) => {
  const cache = emptyCoverCache(t);
  cache.write({
    workId: 1, artistId: 7, variant: 'thumb', contentType: 'image/webp', bytes: Buffer.from([4, 5, 6]),
  });
  const cardOf = (workId) => ({
    workId, pageKey: null, artistId: 7, owned: null, relPath: null, downloadState: 'none',
    sources: [{ source: 'Y', sourcePid: String(workId), originUrl: null }],
  });
  const missing = createMissingList({ artistIdsOf: () => [7], cardsOf: () => [cardOf(1), cardOf(2)] });
  const base = await startServer(t, [
    ...createRestoreRoutes({
      missing,
      service: {},
      pending: {},
      thumbnailVariantsOf: coverThumbnailVariantsOf(cache),
    }),
    ...createCoverRoutes({
      generator: { getCover: async () => assert.fail('补回卡只读缓存，不得触发生成') },
      viewItemsOf: () => [],
      cache,
    }),
  ]);

  const { body } = await call(base, '/api/restore/missing');
  assert.deepEqual(
    body.items.map((i) => [i.workId, i.thumbnailVariants.map((c) => c.variant)]),
    [[1, ['thumb']], [2, []]],
  );
  assert.match(body.items[0].thumbnailVariants[0].revision, /\d+-\d+/, '每档带缓存内容身份');

  const hit = await fetch(`${base}/api/cover/1?localOnly=1&variant=thumb`);
  assert.equal(hit.status, 200);
  assert.deepEqual([...new Uint8Array(await hit.arrayBuffer())], [4, 5, 6]);
  assert.equal((await call(base, '/api/cover/2?localOnly=1&variant=thumb')).status, 404);
});

// F-07：可用性必须与实际读出（/api/cover?localOnly=1 的 cache.read）一致；
// 优先档读不出时不得挡住可读的样本档，两档都读不出才报无图。
test('503/F-07 损坏的优先档不得掩盖可读的样本档；两档都读不出才无图', async (t) => {
  const { cache, dir } = cacheAt(t);
  cache.write({ workId: 1, artistId: 7, variant: 'thumb', contentType: 'image/webp', bytes: Buffer.from([4, 5, 6]) });
  cache.write({ workId: 1, artistId: 7, variant: 'sample', contentType: 'image/webp', bytes: Buffer.from([7, 8, 9]) });
  cache.write({ workId: 2, artistId: 7, variant: 'thumb', contentType: 'image/webp', bytes: Buffer.from([1]) });
  cache.write({ workId: 2, artistId: 7, variant: 'sample', contentType: 'image/webp', bytes: Buffer.from([2]) });
  // 只毁掉元数据：索引里仍有这两档，但 cache.read 已读不出。
  fs.rmSync(path.join(dir, 'cover', '1_single_thumb.meta.json'));
  fs.rmSync(path.join(dir, 'cover', '2_single_thumb.meta.json'));
  fs.rmSync(path.join(dir, 'cover', '2_single.meta.json'));

  const cardOf = (workId) => ({
    workId, pageKey: null, artistId: 7, owned: null, relPath: null, downloadState: 'none',
    sources: [{ source: 'Y', sourcePid: String(workId), originUrl: null }],
  });
  const missing = createMissingList({ artistIdsOf: () => [7], cardsOf: () => [cardOf(1), cardOf(2)] });
  let generated = 0;
  const base = await startServer(t, [
    ...createRestoreRoutes({ missing, service: {}, pending: {}, thumbnailVariantsOf: coverThumbnailVariantsOf(cache) }),
    ...createCoverRoutes({
      generator: { getCover: async () => { generated += 1; return { ok: false, reason: 'cover_unavailable' }; } },
      viewItemsOf: () => [],
      cache,
    }),
  ]);

  const { body } = await call(base, '/api/restore/missing');
  assert.deepEqual(
    body.items.map((i) => [i.workId, i.thumbnailVariants.map((c) => c.variant)]),
    [[1, ['sample']], [2, []]],
    '清单只报告真正读得出的变体，按 thumb → sample 顺序',
  );

  assert.equal((await call(base, '/api/cover/1?localOnly=1&variant=thumb')).status, 404, '损坏档读不出');
  const hit = await fetch(`${base}/api/cover/1?localOnly=1&variant=sample`);
  assert.equal(hit.status, 200);
  assert.deepEqual([...new Uint8Array(await hit.arrayBuffer())], [7, 8, 9], '样本档仍可显示');
  assert.equal((await call(base, '/api/cover/2?localOnly=1&variant=sample')).status, 404);
  assert.equal(generated, 0, '只读缓存，不触发生成也不远程取图');
});

test('503/F-07 两档都可读时按瀑布流默认顺序报告', async (t) => {
  const { cache } = cacheAt(t);
  cache.write({ workId: 1, artistId: 7, variant: 'thumb', contentType: 'image/webp', bytes: Buffer.from([4]) });
  cache.write({ workId: 1, artistId: 7, variant: 'sample', contentType: 'image/webp', bytes: Buffer.from([5]) });
  const cardOf = () => ({
    workId: 1, pageKey: null, artistId: 7, owned: null, relPath: null, downloadState: 'none',
    sources: [{ source: 'Y', sourcePid: '1', originUrl: null }],
  });
  const missing = createMissingList({ artistIdsOf: () => [7], cardsOf: () => [cardOf()] });
  const base = await startServer(t, createRestoreRoutes({
    missing, service: {}, pending: {}, thumbnailVariantsOf: coverThumbnailVariantsOf(cache),
  }));
  const { body } = await call(base, '/api/restore/missing');
  assert.deepEqual(body.items[0].thumbnailVariants.map((c) => c.variant), ['thumb', 'sample']);
});
