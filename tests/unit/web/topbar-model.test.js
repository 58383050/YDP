// B05 M3 顶栏纯函数单测（seq 106/457/459/460/462/991）：右侧七项全序、溢出/渐隐、吸附、重置判定。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIONS,
  overflowOf,
  edges,
  snapTarget,
  shouldResetScroll,
} from '../../../src/web/shell/topbar-model.js';

test('458/108 右侧七项全序固定：画师→下载→S04→主题→全屏→设置→退出，运行时不可变', () => {
  assert.deepEqual(
    ACTIONS.map((a) => a.id),
    ['misc-search', 'artists', 'downloads', 's04', 'theme', 'fullscreen', 'settings', 'exit'],
  );
  assert.equal(Object.isFrozen(ACTIONS), true);
  assert.equal(ACTIONS.every((a) => Object.isFrozen(a)), true);
  assert.throws(() => ACTIONS.push({ id: 'more' }), TypeError);
});

test('459 溢出与两端渐隐：无溢出不显示；左端/右端按真实位置各自消失', () => {
  const none = overflowOf([100, 100], 300);
  assert.deepEqual(none, { overflow: false, maxScroll: 0 });
  assert.deepEqual(edges(0, none.maxScroll), { left: false, right: false });

  const geo = overflowOf([100, 100, 100], 150);
  assert.deepEqual(geo, { overflow: true, maxScroll: 150 });
  assert.deepEqual(edges(0, geo.maxScroll), { left: false, right: true });
  assert.deepEqual(edges(60, geo.maxScroll), { left: true, right: true });
  assert.deepEqual(edges(150, geo.maxScroll), { left: true, right: false });
});

test('460 吸附停在按钮起始边界（含两端），不越过可滚上限', () => {
  const widths = [100, 100, 100];
  assert.equal(snapTarget(0, widths, 150), 0);
  assert.equal(snapTarget(40, widths, 150), 0); // 更靠近首项起点
  assert.equal(snapTarget(140, widths, 150), 150); // 更靠近可滚上限（末项完整可达）
  assert.equal(snapTarget(96, widths, 150), 100);
  assert.equal(snapTarget(999, widths, 150), 150);
  assert.equal(snapTarget(20, [], 0), 0, '无溢出不吸附');
});

test('462 重显/重进入回首位判定：enter 恒真、reveal 只在反转时真、普通渲染恒假', () => {
  assert.equal(shouldResetScroll({ kind: 'enter', prevVisible: false, visible: true }), true);
  assert.equal(shouldResetScroll({ kind: 'reveal', prevVisible: false, visible: true }), true);
  assert.equal(shouldResetScroll({ kind: 'reveal', prevVisible: true, visible: true }), false);
  assert.equal(shouldResetScroll({ kind: 'render', prevVisible: false, visible: true }), false);
});
