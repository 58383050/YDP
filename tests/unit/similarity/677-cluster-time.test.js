import test from 'node:test';
import assert from 'node:assert/strict';
import { clusterTime } from '../../../src/server/similarity/cluster.js';

test('677 簇定位时间只看合格新图：更晚的旧图不把簇拖走', () => {
  const cluster = {
    members: [
      { workId: 1, pageKey: null, qualifiedNew: 0, postedAt: 900 },
      { workId: 2, pageKey: null, qualifiedNew: 1, postedAt: 100 },
      { workId: 3, pageKey: null, qualifiedNew: 1, postedAt: 200 },
    ],
  };
  assert.equal(clusterTime(cluster, { postedAtOfPage: (page) => page.postedAt ?? null }), 200);
});
