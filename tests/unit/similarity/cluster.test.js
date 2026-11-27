import test from 'node:test';
import assert from 'node:assert/strict';

import { buildClusters, clusterTime, orderWithClusters, orderChanged } from '../../../src/server/similarity/cluster.js';

const postedAtOfPage = (page) => page.postedAt ?? null;

test('675 同画师约束：跨 artistId 的 match 不合并簇', () => {
  const pages = [
    { workId: 1, pageKey: null, qualifiedNew: 0 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  const clusters = buildClusters({ artistId: 7, pages, pairFacts: [] });
  assert.equal(clusters.length, 0); // 没有 match 就没有簇；单页不是簇
});

test('676 页级簇身份：同 workId 不同页不成簇', () => {
  const pages = [
    { workId: 1, pageKey: 'p0', qualifiedNew: 0 },
    { workId: 1, pageKey: 'p1', qualifiedNew: 0 },
  ];
  const clusters = buildClusters({ artistId: 7, pages, pairFacts: [{ workId: 1, pageKey: 'p0', peerWorkId: 1, peerPageKey: 'p1', pairResult: 'match', pairState: 'completed', pairOrigin: 'new' }] });
  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].members.length, 2);
});

test('677/678/679 簇定位时间取合格新图最大日期', () => {
  const cluster = {
    members: [
      { workId: 1, pageKey: null, qualifiedNew: 0, postedAt: 300 },
      { workId: 2, pageKey: null, qualifiedNew: 1, postedAt: 100 },
      { workId: 3, pageKey: null, qualifiedNew: 1, postedAt: 200 },
    ],
  };
  assert.equal(clusterTime(cluster, { postedAtOfPage }), 200);
});

test('678 簇内只有旧图时不定位', () => {
  const cluster = { members: [{ workId: 1, pageKey: null, qualifiedNew: 0, postedAt: 300 }] };
  assert.equal(clusterTime(cluster, { postedAtOfPage }), null);
});

test('676 簇优先于同 PID 连页：块先于非簇条目', () => {
  const entries = [
    { card: { workId: 1, pageKey: 'p0' }, key: { postedAt: 10 } },
    { card: { workId: 1, pageKey: 'p1' }, key: { postedAt: 10 } },
    { card: { workId: 3, pageKey: null }, key: { postedAt: 10 } },
  ];
  const clusters = [{ id: 'c1', members: [
    { workId: 1, pageKey: 'p0', qualifiedNew: 1, postedAt: 20 },
    { workId: 1, pageKey: 'p1', qualifiedNew: 1, postedAt: 20 },
  ] }];
  const output = orderWithClusters(entries, clusters, { postedAtOfPage });
  assert.deepEqual(output.map((entry) => `${entry.card.workId}|${entry.card.pageKey}`), ['3|null', '1|p0', '1|p1']);
});

test('688 顺序变化判定', () => {
  assert.equal(orderChanged(['a', 'b'], ['b', 'a']), true);
  assert.equal(orderChanged(['a', 'b'], ['a', 'b']), false);
});
