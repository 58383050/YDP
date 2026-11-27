// 805：默认全部不勾选，交由用户主动选择。
import test from 'node:test';
import assert from 'node:assert/strict';
import { summaryOf, toggleItem, pruneSelection, downloadBody } from '../../../src/web/restore/restore-model.js';
import { getRestoreSelected } from '../../../src/web/shell/store.js';

const items = [
  { workId: 1, pageKey: 'p0', recorded: true },
  { workId: 2, pageKey: null, recorded: false },
];

test('805 默认全不勾选：会话态初值为空集合，勾选与剪枝后才产生请求体', () => {
  assert.deepEqual(getRestoreSelected(), []);
  assert.deepEqual(summaryOf(getRestoreSelected(), items), { total: 0, visibleSelected: 0 });

  let selected = toggleItem([], items[1]);
  assert.deepEqual(selected, ['2#']);
  assert.deepEqual(toggleItem(selected, items[1]), []);
  assert.deepEqual(pruneSelection(['1#p0', '99#p0'], items), ['1#p0']);
  assert.deepEqual(downloadBody(['2#'], items), { items: [{ workId: 2, pageKey: null }] });
});
