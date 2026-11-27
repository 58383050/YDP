import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClusters, orderWithClusters } from '../../../src/server/similarity/cluster.js';

const postedAtOfPage = (page) => page.postedAt ?? null;
const entry = (workId, postedAt, sourcePid = null) => ({
  card: { workId, pageKey: null, sourcePid },
  key: { postedAt },
});

test('676/678 无匹配单页不成簇，也不得改变既定时间序', () => {
  const pages = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
    { workId: 3, pageKey: null, qualifiedNew: 0 },
  ];
  const clusters = buildClusters({ artistId: 7, pages, pairFacts: [] });
  assert.deepEqual(clusters, [], '没有 match 事实就没有簇');

  const entries = [entry(30, 30), entry(20, 20), entry(10, 10)];
  const output = orderWithClusters(entries, clusters, { postedAtOfPage });
  assert.deepEqual(output.map((row) => row.card.workId), [30, 20, 10]);
});

test('680 同间隙多簇按各自合格新图定位时间合并，不按枚举顺序', () => {
  const entries = [entry(10, 10), entry(20, 20), entry(40, 40), entry(50, 50)];
  const clusters = [
    { id: 'c40', members: [{ workId: 40, pageKey: null, qualifiedNew: 1, postedAt: 40 }] },
    { id: 'c20', members: [{ workId: 20, pageKey: null, qualifiedNew: 1, postedAt: 20 }] },
  ];
  const output = orderWithClusters(entries, clusters, { postedAtOfPage });
  assert.deepEqual(output.map((row) => row.card.workId), [10, 20, 40, 50]);
});

test('680 同间隙同时间多簇按既定稳定顺位，跨 PID 簇整体优先于连页', () => {
  const entries = [
    entry(10, 10, 1),
    entry(35, 35, 2),
    entry(36, 36, 1),
    entry(45, 35, 2),
    entry(46, 36, 1),
    entry(50, 50, 1),
  ];
  const clusters = [
    { id: 'c45', members: [
      { workId: 45, pageKey: null, qualifiedNew: 1, postedAt: 35 },
      { workId: 46, pageKey: null, qualifiedNew: 0, postedAt: 36 },
    ] },
    { id: 'c35', members: [
      { workId: 35, pageKey: null, qualifiedNew: 1, postedAt: 35 },
      { workId: 36, pageKey: null, qualifiedNew: 0, postedAt: 36 },
    ] },
  ];
  const output = orderWithClusters(entries, clusters, { postedAtOfPage });
  assert.deepEqual(output.map((row) => row.card.workId), [10, 35, 36, 45, 46, 50]);
  // 跨 PID 簇（35＝P2、36＝P1 与 45＝P2、46＝P1）各自连续；PID 顺序不得把簇拆开。
  for (const pair of [[35, 36], [45, 46]]) {
    const indexes = pair.map((workId) => output.findIndex((row) => row.card.workId === workId));
    assert.equal(Math.abs(indexes[0] - indexes[1]), 1);
  }
});
