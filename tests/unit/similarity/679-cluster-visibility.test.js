import test from 'node:test';
import assert from 'node:assert/strict';
import { orderWithClusters } from '../../../src/server/similarity/cluster.js';

test('679 簇块按定位时间插入所在位置，不固定回锚点原位', () => {
  const entries = [
    { card: { workId: 30, pageKey: null }, key: { postedAt: 30 } },
    { card: { workId: 20, pageKey: null }, key: { postedAt: 20 } },
    { card: { workId: 10, pageKey: null }, key: { postedAt: 10 } },
  ];
  const clusters = [{ id: 'c1', members: [{ workId: 20, pageKey: null, qualifiedNew: 1, postedAt: 20 }] }];
  const output = orderWithClusters(entries, clusters, { postedAtOfPage: (page) => page.postedAt ?? null });
  assert.deepEqual(output.map((entry) => entry.card.workId), [20, 30, 10]);
});
