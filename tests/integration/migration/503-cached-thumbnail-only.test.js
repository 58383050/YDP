// B07 M3 seq 503：localOnly=1 只读既有缓存，绝不生成或远程取图；有无缩略图不改变缺图判定。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { createMissingList } from '../../../src/server/restore/missing.js';
import { createRestoreRoutes } from '../../../src/server/restore/routes.js';
import { call, startServer } from '../library/_fixture.js';

function coverCache(t) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-cover-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const cache = createCoverCache({ dataDir });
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

test('503 清单项带画师名与 thumbnailAvailable；已下载作品不因缺图判定变化', async (t) => {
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
    thumbnailAvailableOf: ({ workId, pageKey }) => cache.has(workId, pageKey),
  }));

  const { body } = await call(base, '/api/restore/missing');

  assert.deepEqual(
    body.items.map((i) => [i.workId, i.artistName, i.thumbnailAvailable, i.recorded]),
    [[1, 'alice', true, false], [2, 'alice', false, false]],
  );
});
