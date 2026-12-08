// B07 M3 seq 503 / F-07：缓存内容身份。
// 清单的档位名按「读得出」给出；字节被修复（同档重写）后档位名可以完全不变，
// 因此清单必须同时报告每档的内容身份 revision，卡片才能据此从优先档重新尝试。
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
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-revision-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  return { cache: createCoverCache({ dataDir }), dataDir };
}

function cardOf(workId) {
  return {
    workId, pageKey: null, artistId: 7, owned: null, relPath: null, downloadState: 'none',
    sources: [{ source: 'Y', sourcePid: String(workId), originUrl: null }],
  };
}

async function listVariants(base) {
  const { body } = await call(base, '/api/restore/missing');
  return body.items[0].thumbnailVariants;
}

test('503/F-07 同档字节修复后清单 revision 变化、档位名不变', async (t) => {
  const { cache, dataDir } = cacheAt(t);
  cache.write({ workId: 1, artistId: 7, variant: 'thumb', contentType: 'image/webp', bytes: Buffer.from([4, 5, 6]) });
  const missing = createMissingList({ artistIdsOf: () => [7], cardsOf: () => [cardOf(1)] });
  const base = await startServer(t, [
    ...createRestoreRoutes({ missing, service: {}, pending: {}, thumbnailVariantsOf: coverThumbnailVariantsOf(cache) }),
    ...createCoverRoutes({ generator: { getCover: async () => assert.fail('补回卡只读缓存') }, viewItemsOf: () => [], cache }),
  ]);

  const before = await listVariants(base);
  assert.deepEqual(before.map((c) => c.variant), ['thumb']);
  assert.match(before[0].revision, /^\d+-[\d.]+$/, '清单必须报告缓存内容身份');

  // 修复同一档：字节换成等长新图（真实修复链同样只重写该档文件，档位名不变）。
  cache.write({ workId: 1, artistId: 7, variant: 'thumb', contentType: 'image/webp', bytes: Buffer.from([7, 8, 9]) });
  const binPath = path.join(dataDir, 'cover', '1_single_thumb.bin');
  const later = new Date(Date.now() + 2000);
  fs.utimesSync(binPath, later, later);

  const repaired = await listVariants(base);
  assert.deepEqual(repaired.map((c) => c.variant), ['thumb'], '修复不改变档位名');
  assert.notEqual(repaired[0].revision, before[0].revision, '同档字节修复后内容身份必须变化，卡片才会重新尝试');

  const hit = await fetch(`${base}/api/cover/1?localOnly=1&variant=thumb&rev=${encodeURIComponent(repaired[0].revision)}`);
  assert.equal(hit.status, 200);
  assert.deepEqual([...new Uint8Array(await hit.arrayBuffer())], [7, 8, 9], '修复后的字节确实可读出');
});

test('503/F-07 内容未变时 revision 稳定，不制造无谓重试', async (t) => {
  const { cache } = cacheAt(t);
  cache.write({ workId: 1, artistId: 7, variant: 'thumb', contentType: 'image/webp', bytes: Buffer.from([4]) });
  const missing = createMissingList({ artistIdsOf: () => [7], cardsOf: () => [cardOf(1)] });
  const base = await startServer(t, createRestoreRoutes({
    missing, service: {}, pending: {}, thumbnailVariantsOf: coverThumbnailVariantsOf(cache),
  }));

  const first = await listVariants(base);
  const second = await listVariants(base);
  assert.deepEqual(second, first);
});
