// 第4阶段（用户 2026-12-19 裁决）：瀑布流宽高筛选的条件树求值。
// 规则原文：宽度 x、高度 y 的比较条件可自由增减，与/或/非逻辑可自由组合、支持嵌套条件组，
// 整组可开关，保存设置后即时作用于瀑布流；两个阈值均为下限
// （示例 (x>=1700 或 y>=1700) 并且 (x>=770 且 y>=770)）；未知尺寸暂放行，待取得后重判。
// 求值必须是纯函数（输入→输出、不碰 DB/UI），因此本文件只测语义，不启动服务。
// 拟定落点（阶段到达时按实际实现重新核对）：src/server/waterfall/resolution-filter.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WATERFALL_PREF_KEYS,
  isWaterfallPref,
  validatePrefValue,
} from '../../../src/server/platform/ui-pref-catalog.js';

const MODULE = new URL('../../../src/server/waterfall/resolution-filter.js', import.meta.url);
const load = () => import(MODULE.href);

// 条件节点构造器：只描述用户可表达的形状，不预设内部存储字段名之外的语义。
const cmp = (axis, op, value) => ({ kind: 'cmp', axis, op, value });
const group = (op, children, enabled = true) => ({ kind: 'group', op, enabled, children });
const not = (child) => ({ kind: 'not', child });
const tree = (...children) => ({ enabled: true, root: group('and', children) });

// 用户裁决原文的示例：长边至少 1700、短边至少 770。
const USER_EXAMPLE = tree(
  group('or', [cmp('width', 'gte', 1700), cmp('height', 'gte', 1700)]),
  group('and', [cmp('width', 'gte', 770), cmp('height', 'gte', 770)]),
);

test('第4阶段 筛选：条件可自由增减——单个条件与多个条件各自生效', async () => {
  const { matchesResolution } = await load();
  const onlyWidth = tree(cmp('width', 'gte', 1000));
  assert.equal(matchesResolution(onlyWidth, { width: 1000, height: 10 }), true);
  assert.equal(matchesResolution(onlyWidth, { width: 999, height: 9999 }), false);

  const two = tree(cmp('width', 'gte', 1000), cmp('height', 'gte', 500));
  assert.equal(matchesResolution(two, { width: 1000, height: 500 }), true);
  assert.equal(matchesResolution(two, { width: 1000, height: 499 }), false, '增加的条件必须参与');
  assert.equal(matchesResolution(tree(), { width: 1, height: 1 }), true, '无条件时全部放行');
});

test('第4阶段 筛选：与/或可自由组合，用户示例阈值即长边 1700、短边 770', async () => {
  const { matchesResolution } = await load();
  const cases = [
    [{ width: 1700, height: 770 }, true],
    [{ width: 770, height: 1700 }, true],
    [{ width: 2000, height: 1000 }, true],
    [{ width: 1699, height: 900 }, false], // 长边不足且短边也不足
    [{ width: 1700, height: 769 }, false], // 长边够、短边差 1px
    [{ width: 769, height: 1700 }, false],
  ];
  for (const [resolution, expected] of cases) {
    assert.equal(matchesResolution(USER_EXAMPLE, resolution), expected, JSON.stringify(resolution));
  }
});

test('第4阶段 筛选：非可对任意子树取反，嵌套条件组按树求值', async () => {
  const { matchesResolution } = await load();
  const wide = cmp('width', 'gte', 2000);
  const tall = cmp('height', 'gte', 2000);
  const notBoth = tree(not(group('and', [wide, tall])));
  assert.equal(matchesResolution(notBoth, { width: 2000, height: 2000 }), false);
  assert.equal(matchesResolution(notBoth, { width: 2000, height: 100 }), true);

  // 三层嵌套：(x>=1000 且 (y>=1000 或 非(x>=3000))) —— 求值必须递归到叶子。
  const nested = tree(
    cmp('width', 'gte', 1000),
    group('or', [cmp('height', 'gte', 1000), not(cmp('width', 'gte', 3000))]),
  );
  assert.equal(matchesResolution(nested, { width: 1500, height: 1200 }), true);
  assert.equal(matchesResolution(nested, { width: 1500, height: 900 }), true, '非分支放行');
  assert.equal(matchesResolution(nested, { width: 3500, height: 900 }), false, '非分支收紧');
  assert.equal(matchesResolution(nested, { width: 900, height: 5000 }), false, '外层与条件生效');
});

test('第4阶段 筛选：整组可开关——关闭的组不参与求值，其余条件照常', async () => {
  const { matchesResolution } = await load();
  const off = tree(
    cmp('width', 'gte', 1000),
    group('and', [cmp('height', 'gte', 5000)], false),
  );
  assert.equal(matchesResolution(off, { width: 1200, height: 10 }), true, '关闭的组整体失效');
  const on = tree(
    cmp('width', 'gte', 1000),
    group('and', [cmp('height', 'gte', 5000)], true),
  );
  assert.equal(matchesResolution(on, { width: 1200, height: 10 }), false, '开启的组必须生效');

  const allOff = { enabled: false, root: group('and', [cmp('width', 'gte', 99999)]) };
  assert.equal(matchesResolution(allOff, { width: 1, height: 1 }), true, '整组总开关关闭＝不筛选');
});

test('第4阶段 筛选：比较符只含下限/等于/上限三种，边界值取等号成立', async () => {
  const { matchesResolution } = await load();
  const gte = tree(cmp('width', 'gte', 770));
  const lte = tree(cmp('width', 'lte', 770));
  const eq = tree(cmp('width', 'eq', 770));
  for (const [node, inside, outside] of [
    [gte, 770, 769],
    [lte, 770, 771],
    [eq, 770, 771],
  ]) {
    assert.equal(matchesResolution(node, { width: inside, height: 1 }), true, `边界 ${inside}`);
    assert.equal(matchesResolution(node, { width: outside, height: 1 }), false, `越界 ${outside}`);
  }
});

test('第4阶段 筛选：未知尺寸暂放行，取得尺寸后按同一条树重判', async () => {
  const { matchesResolution } = await load();
  assert.equal(matchesResolution(USER_EXAMPLE, { width: null, height: null }), true);
  assert.equal(matchesResolution(USER_EXAMPLE, { width: 800, height: null }), true, '缺一边也放行');
  assert.equal(matchesResolution(USER_EXAMPLE, { width: null, height: 800 }), true);
  assert.equal(matchesResolution(USER_EXAMPLE, undefined), true, '无尺寸事实即未知');
  // 同一张图尺寸补齐后必须走同一判定，不另立「已放行过就不再筛」的第二套规则。
  assert.equal(matchesResolution(USER_EXAMPLE, { width: 800, height: 600 }), false);
});

test('第4阶段 筛选：偏好键入册且写入端拒绝不可求值的条件树', () => {
  assert.equal(isWaterfallPref('waterfall_resolution_filter'), true, '筛选条件必须可持久化');
  assert.ok(WATERFALL_PREF_KEYS.includes('waterfall_resolution_filter'));
  const ok = validatePrefValue('waterfall_resolution_filter', USER_EXAMPLE);
  assert.equal(typeof ok, 'string', '落库为字符串（与既有偏好同型）');
  assert.deepEqual(JSON.parse(ok), USER_EXAMPLE, '读写不改写已存结构');

  for (const bad of [
    { enabled: true, root: { kind: 'cmp', axis: 'depth', op: 'gte', value: 1 } },
    { enabled: true, root: { kind: 'cmp', axis: 'width', op: 'between', value: 1 } },
    { enabled: true, root: { kind: 'cmp', axis: 'width', op: 'gte', value: -1 } },
    { enabled: true, root: { kind: 'cmp', axis: 'width', op: 'gte', value: 1.5 } },
    { enabled: true, root: { kind: 'group', op: 'xor', children: [] } },
    { enabled: 'yes', root: { kind: 'group', op: 'and', children: [] } },
  ]) {
    assert.throws(
      () => validatePrefValue('waterfall_resolution_filter', bad),
      { status: 400 },
      JSON.stringify(bad),
    );
  }
});
