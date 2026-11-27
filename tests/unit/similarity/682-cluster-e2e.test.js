import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClusters } from '../../../src/server/similarity/cluster.js';

test('682 簇投影不带组别标记字段（e2e 见 tests/e2e/waterfall/cluster.spec.js）', () => {
  const pages = [
    { workId: 1, pageKey: null, qualifiedNew: 0 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  const clusters = buildClusters({
    artistId: 7,
    pages,
    pairFacts: [{ workId: 1, pageKey: null, peerWorkId: 2, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' }],
  });
  assert.equal(clusters.length, 1);
  for (const cluster of clusters) {
    assert.equal(Object.hasOwn(cluster, 'badge'), false);
    assert.equal(Object.hasOwn(cluster, 'group'), false);
  }
});
