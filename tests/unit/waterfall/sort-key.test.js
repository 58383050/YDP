// B05 M1 单元：排序键纯函数（seq 642/647/659/666/667/674；判据＝§7 验法与 GM-199/200/018/019/020）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displaySourceOf, postedAtOf, sourcePidOf } from '../../../src/server/waterfall/display-source.js';
import { sourceRankFor, pageRank, compareWorks } from '../../../src/server/waterfall/sort-key.js';

// priority.pick 替身：image 维 P>Y>D（与 009 种子一致），只认 isValid 通过的源。
const pick = (dimension, isValid) => (dimension === 'image' ? ['P', 'Y', 'D'].find(isValid) ?? null : null);
const rankOf = sourceRankFor(['P', 'Y', 'D']);

// 排序键预计算替身（§8.2 输入面）：sourcePid＝展示来源那条 work_source 的平台作品 ID。
const keyOf = (sources, sourcePid, pageKey = null) => {
  const displaySource = displaySourceOf(sources, pick);
  return {
    postedAt: postedAtOf(sources, displaySource),
    sourceRank: displaySource == null ? Number.MAX_SAFE_INTEGER : rankOf(displaySource),
    sourcePid,
    pageKey,
  };
};
const cmp = (a, b) => compareWorks(a, b);

test('642 上传日期非created_at', () => {
  // 只取展示来源 work_source 的 posted_at（016 新事实）；created_at 不在输入面，无从回退。
  const sources = [
    { source: 'Y', postedAt: 111, status: 'available' },
    { source: 'P', postedAt: 222, status: 'available' },
  ];
  assert.equal(postedAtOf(sources, 'P'), 222); // GM-019：展示来源 P>Y>D → 取 P 的时间
  assert.equal(postedAtOf(sources, 'Y'), 111);
  // 缺失返回 null：绝不回退 created_at／本地时间（GM-018/020）
  assert.equal(postedAtOf([{ source: 'Y', postedAt: null, status: 'available' }], 'Y'), null);
  assert.equal(postedAtOf([], 'P'), null);
  assert.equal(postedAtOf(sources, null), null);
  // 比较器对缺失日期确定性排尾（技术异常不给伪位置），不与已知日期冒充同时间
  const known = keyOf([{ source: 'Y', postedAt: 100, status: 'available' }], '1');
  const unknown = keyOf([{ source: 'Y', postedAt: null, status: 'available' }], '2');
  assert.equal(cmp(known, unknown), -1);
  assert.equal(cmp(unknown, known), 1);
  assert.equal(cmp(unknown, unknown), 0);
});

test('647 p0p1连续与簇优先', () => {
  // 前半（本 M 落点 WF/SK:pageRank）：同 PID 多页 p0→p1 连续排列；单页卡排其后。
  // 后半「簇优先」落点＝M5 SIM/CLUS:clusterPriority（§9 次落点随 M5 交付验证）。
  assert.equal(pageRank('p0'), 0);
  assert.equal(pageRank('p1'), 1);
  assert.equal(pageRank('p12'), 12);
  assert.equal(pageRank('p00'), 0);
  // 非页键（含空串、坏形状）与单页卡同落尾秩：页键解释只在 platform/page-key.js 一处。
  assert.equal(pageRank(null), Number.MAX_SAFE_INTEGER);
  assert.equal(pageRank(''), Number.MAX_SAFE_INTEGER);
  assert.equal(pageRank('p'), Number.MAX_SAFE_INTEGER);
  assert.equal(pageRank('pX'), Number.MAX_SAFE_INTEGER);
  const p0 = keyOf([{ source: 'Y', postedAt: 5, status: 'available' }], '7', 'p0');
  const p1 = keyOf([{ source: 'Y', postedAt: 5, status: 'available' }], '7', 'p1');
  assert.equal(cmp(p0, p1), -1);
  assert.equal(cmp(p1, p0), 1);
  const single = keyOf([{ source: 'Y', postedAt: 5, status: 'available' }], '7', null);
  assert.equal(cmp(p1, single), -1);
});

test('659 补扫不置顶', () => {
  // 补扫旧作按全局时间入位，不额外置顶：比较器无任何置顶分支（GM-323/GM-133）。
  const old = keyOf([{ source: 'Y', postedAt: 1, status: 'available' }], '100');
  const fresh = keyOf([{ source: 'Y', postedAt: 999, status: 'available' }], '101');
  assert.equal(cmp(old, fresh), -1); // 旧图仍在前，无论登记先后
  assert.equal(cmp(fresh, old), 1);
});

test('666 平台内ID序与PYD并列', () => {
  // 同平台同时间 → 平台作品 ID 旧到新（GM-199；键源＝展示来源 sourcePid，非本地自增 work.id——
  // 补扫/跨账号合并下入库顺序与平台 ID 序会分叉，F2 一审探针同型：900 先入库仍须排在 100 后）。
  const yLate = keyOf([{ source: 'Y', postedAt: 10, status: 'available' }], '900');
  const yEarly = keyOf([{ source: 'Y', postedAt: 10, status: 'available' }], '100');
  assert.equal(cmp(yLate, yEarly), 1); // 平台 ID 大者靠后（数值序 100 < 900，非字典序）
  const p = keyOf([{ source: 'P', postedAt: 10, status: 'available' }], '9');
  const d = keyOf([{ source: 'D', postedAt: 10, status: 'available' }], '1');
  assert.equal(cmp(p, d), -1); // 同时间 P 先于 D，与 ID 无关（GM-200）
});

test('667 全局旧到新PYD稳定ID', () => {
  // 全序链：发布时间旧→新 → 展示来源 P>Y>D → 平台作品 ID 稳定（GM-200）。
  const seq = [
    keyOf([{ source: 'Y', postedAt: 30, status: 'available' }], '5'),
    keyOf([{ source: 'Y', postedAt: 10, status: 'available' }], '8'),
    keyOf([{ source: 'D', postedAt: 20, status: 'available' }], '2'),
    keyOf([{ source: 'P', postedAt: 20, status: 'available' }], '9'),
    keyOf([{ source: 'P', postedAt: 20, status: 'available' }], '3'),
  ];
  const sorted = [...seq].sort(cmp);
  assert.deepEqual(
    sorted.map((k) => [k.postedAt, k.sourceRank, k.sourcePid]),
    [
      [10, 1, '8'], // Y@10
      [20, 0, '3'], // P@20 pid3
      [20, 0, '9'], // P@20 pid9
      [20, 2, '2'], // D@20 pid2
      [30, 1, '5'], // Y@30
    ],
  );
  // 展示来源失效回退（P 永久失效 → 取 Y 的时间信息；GM-019「优先选中的来源」）。
  const sources = [
    { source: 'P', postedAt: 1, status: 'unavailable_confirmed' },
    { source: 'Y', postedAt: 2, status: 'available' },
  ];
  assert.equal(displaySourceOf(sources, pick), 'Y');
  assert.equal(postedAtOf(sources, 'Y'), 2);
});

test('R02 来源行选择：日期/ID 只消费展示来源的可用行', () => {
  // 同平台多行（回链归同的真实形态）：displaySourceOf 以「非永久失效」选平台，
  // postedAtOf/sourcePidOf 必须消费同一有效性行（selectedRowOf 单一选择），失效行不污染键。
  const multi = [
    { source: 'Y', sourcePid: '11', postedAt: 100, status: 'unavailable_confirmed' },
    { source: 'Y', sourcePid: '22', postedAt: 50, status: 'available' },
  ];
  assert.equal(displaySourceOf(multi, pick), 'Y');
  assert.equal(postedAtOf(multi, 'Y'), 50);
  assert.equal(sourcePidOf(multi, 'Y'), '22');
});

test('674 不置顶', () => {
  // 漏抓/补录不临时置顶：与 659 同一比较器（无置顶分支）；DPY 标记点职责独立（不进排序输入）。
  const backfilled = keyOf([{ source: 'D', postedAt: 1, status: 'available' }], '50');
  const normal = keyOf([{ source: 'D', postedAt: 2, status: 'available' }], '51');
  assert.equal(cmp(backfilled, normal), -1);
});
