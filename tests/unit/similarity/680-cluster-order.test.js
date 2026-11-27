import test from 'node:test';
import assert from 'node:assert/strict';
import { orderWithClusters } from '../../../src/server/similarity/cluster.js';

test('680 多个定位簇各自落到自身时间在非簇序列中的位置', () => {
  const entries = [
    { card: { workId: 10, pageKey: null }, key: { postedAt: 10 } },
    { card: { workId: 30, pageKey: null }, key: { postedAt: 30 } },
    { card: { workId: 50, pageKey: null }, key: { postedAt: 50 } },
    { card: { workId: 20, pageKey: null }, key: { postedAt: 20 } },
    { card: { workId: 40, pageKey: null }, key: { postedAt: 40 } },
  ];
  const clusters = [
    { id: 'c1', members: [{ workId: 20, pageKey: null, qualifiedNew: 1, postedAt: 20 }] },
    { id: 'c2', members: [{ workId: 40, pageKey: null, qualifiedNew: 1, postedAt: 40 }] },
  ];
  const output = orderWithClusters(entries, clusters, { postedAtOfPage: (page) => page.postedAt ?? null });
  assert.deepEqual(output.map((entry) => entry.card.workId), [10, 20, 30, 40, 50]);
});
