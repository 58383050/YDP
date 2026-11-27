// 807：切换筛选条件时保留已选项，显示跨筛选条件累计已选数量。
import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleItems, selectVisible, summaryOf } from '../../../src/web/restore/restore-model.js';

const items = [
  { workId: 1, pageKey: 'p0', recorded: true },
  { workId: 2, pageKey: null, recorded: false },
  { workId: 3, pageKey: 'p1', recorded: true },
  { workId: 4, pageKey: 'p0', recorded: false },
];

test('807 切换筛选保留已选；跨筛选累计计数由同一已选集合派生', () => {
  const afterRecorded = selectVisible([], visibleItems(items, 'recorded'));
  assert.deepEqual(summaryOf(afterRecorded, visibleItems(items, 'never')), { total: 2, visibleSelected: 0 });
  const afterNever = selectVisible(afterRecorded, visibleItems(items, 'never'));
  assert.deepEqual(summaryOf(afterNever, visibleItems(items, 'never')), { total: 4, visibleSelected: 2 });
  assert.deepEqual(summaryOf(afterRecorded, visibleItems(items, 'all')), { total: 2, visibleSelected: 2 });
});
