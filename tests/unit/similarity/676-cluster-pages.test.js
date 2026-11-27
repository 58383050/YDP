import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClusters, clusterKey } from '../../../src/server/similarity/cluster.js';

test('676 页级簇身份：同 workId 不同页各自成簇而非按作品合并', () => {
  const clusters = buildClusters({
    artistId: 7,
    pages: [
      { workId: 1, pageKey: 'p0', qualifiedNew: 0 },
      { workId: 1, pageKey: 'p1', qualifiedNew: 0 },
    ],
    pairFacts: [{ workId: 1, pageKey: 'p0', peerWorkId: 1, peerPageKey: 'p1', pairResult: 'match', pairState: 'completed', pairOrigin: 'new' }],
  });
  assert.deepEqual(clusters[0].members.map(clusterKey).sort(), ['1|p0', '1|p1']);
  assert.deepEqual(clusters[0].anchor, { workId: 1, pageKey: 'p0' });
});
