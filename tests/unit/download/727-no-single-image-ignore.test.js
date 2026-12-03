import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture } from './_fixture.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import {
  applyBoundary,
  downloadFilterOf,
  excludeDownloaded,
  onlyUndownloaded,
} from '../../../src/server/waterfall/filter.js';

test('727 无单图忽略/不感兴趣独立功能，既有下载状态与 DPY 筛选不变', async (t) => {
  const f = downloadFixture(t);
  const ignoreSurfaces = Object.keys(f.service).filter((key) => /ignore|not.?interest/i.test(key));
  assert.deepEqual(ignoreSurfaces, []);
  const ignoreRoutes = createDownloadRoutes({ service: f.service })
    .filter((route) => /ignore|not.?interest|hidden/i.test(route.path))
    .map((route) => route.path);
  assert.deepEqual(ignoreRoutes, []);

  const downloaded = { owned: 1, present: 1 };
  const deleted = { owned: 1, present: 0 };
  const fresh = { owned: 0, present: 1 };
  assert.equal(excludeDownloaded(downloaded), false);
  assert.equal(excludeDownloaded(deleted), true);
  assert.equal(excludeDownloaded(fresh), true);
  assert.equal(onlyUndownloaded(downloaded), false);
  assert.equal(onlyUndownloaded(deleted), false);
  assert.equal(onlyUndownloaded(fresh), true);
  assert.equal(downloadFilterOf('strict'), excludeDownloaded);
  assert.equal(downloadFilterOf('lenient'), onlyUndownloaded);
  assert.equal(downloadFilterOf('all'), null);

  const cards = [
    { artistId: 1, sources: [{ source: 'Y' }], workId: 10 },
    { artistId: 1, sources: [{ source: 'Y' }], workId: 11 },
  ];
  const visible = applyBoundary(cards, {
    markerOf: (artistId, source) =>
      artistId === 1 && source === 'Y' ? { boundaryWorkId: 10 } : null,
    postedAtOfSource: ({ workId }) => (workId === 10 ? 200 : 100),
    recoveryOf: () => false,
  });
  assert.deepEqual(visible.map((card) => card.workId), [10], '边界作品保留，已看作品隐藏');
});
