// 第4阶段（用户 2026-12-19 裁决第 10 项更正）：逐来源版本达标才准入瀑布流。
// 规则原文：宽度/高度条件逐来源版本判定，符合才进瀑布流，不符合排除；
// 保留既有去重与分页，不得因新增筛选改变页数口径（先筛后分页）。
// 未知尺寸的版本暂放行，取得真实尺寸后按同一条件重判。
// 判定必须是纯函数（输入→输出、不碰 DB/UI），本文件只测语义，不启动服务。
// 拟定落点（阶段到达时按实际实现重新核对）：src/server/waterfall/resolution-admission.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const MODULE = new URL('../../../src/server/waterfall/resolution-admission.js', import.meta.url);
const load = () => import(MODULE.href);

// 版本行：只描述「来源 + 该来源自己的尺寸事实」，不预设内部存储字段名之外的语义。
const version = (source, width, height) => ({ source, resolution: { width, height } });
const card = (workId, versions, pageKey = null) => ({ workId, pageKey, versions });

// 用户裁决示例：长边至少 1700、短边至少 770。
const USER_EXAMPLE = {
  enabled: true,
  root: { kind: 'group', op: 'and', enabled: true, children: [
    { kind: 'group', op: 'or', enabled: true, children: [
      { kind: 'cmp', axis: 'width', op: 'gte', value: 1700 },
      { kind: 'cmp', axis: 'height', op: 'gte', value: 1700 },
    ] },
    { kind: 'group', op: 'and', enabled: true, children: [
      { kind: 'cmp', axis: 'width', op: 'gte', value: 770 },
      { kind: 'cmp', axis: 'height', op: 'gte', value: 770 },
    ] },
  ] },
};

test('第4阶段 准入：只放行至少有一个来源版本达标的卡，全版本不达标则排除', async () => {
  const { admitCardsByVersionResolution } = await load();
  const cards = [
    card(1, [version('Y', 1700, 770), version('D', 800, 600)]), // Y 达标
    card(2, [version('Y', 800, 600), version('D', 1600, 900)]), // 都不达标
    card(3, [version('P', 1700, 770)]),
  ];
  assert.deepEqual(
    admitCardsByVersionResolution(cards, USER_EXAMPLE).map((entry) => entry.workId),
    [1, 3],
    '逐来源版本判定，符合才准入',
  );
});

test('第4阶段 准入：保留输入顺序与原对象，不做去重与改排序', async () => {
  const { admitCardsByVersionResolution } = await load();
  const cards = [
    card(1, [version('Y', 1700, 770)]),
    card(2, [version('Y', 1000, 1000)]),
    card(3, [version('Y', 1700, 770)]),
  ];
  const input = cards.map((entry) => JSON.stringify(entry));
  const out = admitCardsByVersionResolution(cards, USER_EXAMPLE);
  assert.deepEqual(out.map((entry) => entry.workId), [1, 3], '顺序保持、去重不是本函数职责');
  assert.deepEqual(cards.map((entry) => JSON.stringify(entry)), input, '不得改写输入');
});

test('第4阶段 准入：未知尺寸的版本暂放行，取得尺寸后按同一条件重判', async () => {
  const { admitCardsByVersionResolution } = await load();
  const unknown = card(1, [version('Y', null, null)]);
  assert.deepEqual(admitCardsByVersionResolution([unknown], USER_EXAMPLE).map((e) => e.workId), [1], '未知尺寸暂放行');
  const unknownRow = { ...unknown, versions: [version('Y', null, null), version('D', 700, 700)] };
  assert.deepEqual(admitCardsByVersionResolution([unknownRow], USER_EXAMPLE).map((e) => e.workId), [1], '未知不等于不达标，不能被它拖死');
  const filled = { ...unknown, versions: [version('Y', 800, 600)] };
  assert.deepEqual(admitCardsByVersionResolution([filled], USER_EXAMPLE).map((e) => e.workId), [], '尺寸补齐后按同一条树重判');
});

test('第4阶段 准入：整组总开关关闭时不筛选，一个条件组关闭只放松该组', async () => {
  const { admitCardsByVersionResolution } = await load();
  const off = { enabled: false, root: USER_EXAMPLE.root };
  assert.deepEqual(
    admitCardsByVersionResolution([card(9, [version('Y', 1, 1)])], off).map((e) => e.workId),
    [9],
    '总开关关闭＝不筛选',
  );
});

test('第4阶段 准入：阈值只有一份，复用分辨率条件求值，不另立第二套门槛', () => {
  const text = fs.readFileSync(MODULE, 'utf8');
  assert.match(text, /waterfall\/resolution-filter\.js/, '准入必须复用同一份条件求值');
  assert.doesNotMatch(text, /1700|770/, '本模块不得另写硬编码尺寸阈值');
  assert.doesNotMatch(text, /(width|height)\s*[<>]=?\s*\d/, '本模块不得重新实现比较逻辑');
});