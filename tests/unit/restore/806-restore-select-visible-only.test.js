// 806：全选只选当前筛选可见的图片；隐藏项不受影响。
import test from 'node:test';
import assert from 'node:assert/strict';
import { itemKey, visibleItems, selectVisible } from '../../../src/web/restore/restore-model.js';

const items = [
  { workId: 1, pageKey: 'p0', recorded: true },
  { workId: 2, pageKey: null, recorded: false },
  { workId: 3, pageKey: 'p1', recorded: true },
  { workId: 4, pageKey: 'p0', recorded: false },
];

test('806 全选只选当前筛选可见项，隐藏项不受影响且不重复', () => {
  const visible = visibleItems(items, 'recorded');
  assert.deepEqual(visible.map((i) => i.workId), [1, 3]);
  const picked = selectVisible([], visible);
  assert.deepEqual(picked, [itemKey(items[0]), itemKey(items[2])]);
  assert.equal(picked.includes(itemKey(items[1])), false);
  assert.deepEqual(selectVisible(picked, visible), picked);
});
