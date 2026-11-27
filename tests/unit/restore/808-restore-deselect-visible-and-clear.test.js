// 808：取消全选只取消当前筛选可见已选项；提供独立「清空所有选择」动作。
import test from 'node:test';
import assert from 'node:assert/strict';
import { itemKey, visibleItems, selectVisible, deselectVisible } from '../../../src/web/restore/restore-model.js';
import { getRestoreSelected, setRestoreSelected } from '../../../src/web/shell/store.js';

const items = [
  { workId: 1, pageKey: 'p0', recorded: true },
  { workId: 2, pageKey: null, recorded: false },
  { workId: 3, pageKey: 'p1', recorded: true },
  { workId: 4, pageKey: 'p0', recorded: false },
];

test('808 只取消当前筛选可见已选；清空所有选择是独立动作', () => {
  const all = selectVisible([], items);
  const kept = deselectVisible(all, visibleItems(items, 'recorded'));
  assert.deepEqual(kept, [itemKey(items[1]), itemKey(items[3])], '隐藏项保持已选');
  setRestoreSelected(all);
  assert.equal(getRestoreSelected().length, 4);
  setRestoreSelected([]);
  assert.deepEqual(getRestoreSelected(), []);
});
