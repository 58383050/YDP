// B05 M2 单元：布局纯函数（WW/LAYOUT:columnCount/cardSpan + WW/WM:placeColumns/visibleFlags）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { columnCount, columnWidth, cardSpan, placeColumns, visibleFlags } from '../../../src/web/waterfall/layout-model.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const GAP = tokens.waterfall.cardGapPx; // 间距唯一权威（P12：cardGapPx=8，e2e 只对此断言）
const PLACEHOLDER = tokens.waterfall.placeholderSpanPx;

test('656 固有比例跨度：实测卡宽为基准，卡高/卡宽对 h/w 的误差 ≤1px', () => {
  // 反证锚点（二审 M2S6-01 实跑）：1280 视口、页面左右各 8px → 网格实宽 1264；3 列 8px 间距
  // → 实际卡宽 416。比例必须以此实测卡宽为基准（旧实现用窗口宽 1280 得 421.33，长图差 99px）。
  const cardWidth = columnWidth(1264, 3, GAP);
  assert.equal(cardWidth, 416);
  for (const [resolution, w, h] of [
    ['800x600', 800, 600],
    ['600x900', 600, 900],
    ['800x16000', 800, 16000],
  ]) {
    // 跨度含一条卡间距（grid 1px 行高＋卡片 marginBottom=gap），故卡高＝跨度－间距
    const height = cardSpan(resolution, cardWidth, GAP, PLACEHOLDER) - GAP;
    const expected = (cardWidth * h) / w;
    // 数值断言（不是「跨度大于」）：差只在 ceil 的 [0,1) 区间内
    assert.ok(height >= expected && height - expected < 1, `${resolution} 卡高差 ${height - expected}px`);
    // 同一事实的比例表述：卡高/卡宽＝h/w，允许误差＝1px 折算的比例
    assert.ok(Math.abs(height / cardWidth - h / w) < 1 / cardWidth + 1e-9, `${resolution} 比例偏差`);
  }
  // 窄视口同一公式（2 列）：列宽变、比例论证不变，不另存一套算法
  const twoCol = columnWidth(1264, 2, GAP);
  const narrowHeight = cardSpan('800x600', twoCol, GAP, PLACEHOLDER) - GAP;
  assert.ok(narrowHeight >= (twoCol * 600) / 800 && narrowHeight - (twoCol * 600) / 800 < 1);
  // w/h 缺失或坏值：L64 同款缺省内容高（不伪造比例）；跨度仍含一条间距
  assert.equal(cardSpan(null, cardWidth, GAP, PLACEHOLDER), PLACEHOLDER + GAP);
  assert.equal(cardSpan('', cardWidth, GAP, PLACEHOLDER), PLACEHOLDER + GAP);
  assert.equal(cardSpan('0x100', cardWidth, GAP, PLACEHOLDER), PLACEHOLDER + GAP);
  assert.equal(cardSpan('bad', cardWidth, GAP, PLACEHOLDER), PLACEHOLDER + GAP);
});

test('664 可见窗口', () => {
  // 列内几何由 placeColumns 给出；本用例的期望值全部手写，不复用同一条公式自证。
  // 单列：一张跨屏长图（16000px）＋三张短图（300px），列内偏移可直接手算。
  const spaces = placeColumns([16000, 300, 300, 300], 1);
  assert.deepEqual(
    spaces.map((s) => [s.column, s.top, s.bottom]),
    [[0, 0, 16000], [0, 16000, 16300], [0, 16300, 16600], [0, 16600, 16900]],
  );
  // 视口落在长图内部（2500—3400）：长图必须渲染；其后的短图与视口无交集 → 不渲染。
  assert.deepEqual(visibleFlags(spaces, { viewTop: 2500, viewHeight: 900, bufferScreens: 0 }), [
    true, false, false, false,
  ]);
  // 视口跨到后三张（15900—16900）：四张都与视口相交 → 全部渲染。
  assert.deepEqual(visibleFlags(spaces, { viewTop: 15900, viewHeight: 1000, bufferScreens: 0 }), [
    true, true, true, true,
  ]);
  // 外扩一屏（默认 1）：2500—3400 外扩到 1600—4300，仍只有长图与之相交（后三张在 16000 之后）。
  assert.deepEqual(visibleFlags(spaces, { viewTop: 2500, viewHeight: 900 }), [true, false, false, false]);
  // 多列：最短列优先（L1197—1232 getColumnIndex），第 4 张落在列 1（列 1/2 同高取靠前）。
  const cols = placeColumns([1000, 300, 300, 300], 3);
  assert.deepEqual(cols.map((s) => s.column), [0, 1, 2, 1]);
  assert.deepEqual(cols.map((s) => s.top), [0, 0, 0, 300]);
});

test('697 单一列数设置（断点表与偏好覆盖）', () => {
  // 列数偏好（ui_pref waterfall_columns 正整数）优先
  assert.equal(columnCount(6, 1920), 6);
  // 未设：L2376—2395 非 fit 断点表（首个 ≥ 视口宽的键；≥1920 无更大键 → default 4）
  assert.equal(columnCount(null, 280), 1);
  assert.equal(columnCount(null, 1000), 2);
  assert.equal(columnCount(null, 1600), 4);
  assert.equal(columnCount(null, 2000), 4);
  assert.equal(columnCount('0', 1920), 4); // '0'＝原件「跟随断点」形态
});
