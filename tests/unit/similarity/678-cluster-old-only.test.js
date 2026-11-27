import test from 'node:test';
import assert from 'node:assert/strict';
import { clusterTime } from '../../../src/server/similarity/cluster.js';

test('678 合格新图无日期时簇不定位（旧图日期不顶替）', () => {
  const cluster = {
    members: [
      { workId: 1, pageKey: null, qualifiedNew: 0, postedAt: 300 },
      { workId: 2, pageKey: null, qualifiedNew: 1, postedAt: null },
    ],
  };
  assert.equal(clusterTime(cluster, { postedAtOfPage: (page) => page.postedAt ?? null }), null);
});
