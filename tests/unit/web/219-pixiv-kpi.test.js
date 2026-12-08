// 219（SC03=A）：P 抓取成果主展示层——新增 PID 合计与新收录图片优先，
// 完整/部分新增 PID 邻近次级；只呈现 P 的真实统计，未知不填 0。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Vue from 'vue/dist/vue.common.js';
import { formatCount } from '../../../src/web/dashboard/format.js';
import { RESULTS_UNKNOWN } from '../../../src/web/dashboard/labels.js';
import { PIXIV_KPI_LABELS } from '../../../src/web/dashboard/pixiv-kpi-labels.js';
import {
  loadSfc, renderSfc, byTestId, componentsOf, textOf,
} from './_notification-sfc.js';

// PixivKpiCards 只读取主题明暗布尔；测试不需要挂载 Vuetify 插件。
Vue.prototype.$vuetify = { theme: { dark: false } };
const tokens = JSON.parse(readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8'));

const kpiCard = () => loadSfc('dashboard/KpiCard.vue', { formatCount, RESULTS_UNKNOWN });

function pixivCards(pixiv) {
  return loadSfc('dashboard/PixivKpiCards.vue', {
    KpiCard: kpiCard(),
    tokens,
    PIXIV_KPI_LABELS,
  });
}

const cardValue = (kpi) => {
  const { tree } = renderSfc(kpiCard(), { kpi, kind: 'pixiv' });
  return textOf(byTestId(tree, 'pixiv-kpi-value')[0]).trim();
};

test('219 P 成果主层固定顺序：新增PID合计/新收录图片在前，完整/部分新增PID 在后', () => {
  const pixiv = { newPidTotal: 7, newImages: 12, completeWorks: 5, partialWorks: 2 };
  const { tree } = renderSfc(pixivCards(pixiv), { pixiv });
  const cards = componentsOf(tree, 'KpiCard');
  assert.deepEqual(cards.map((node) => node.componentOptions.propsData.kpi.key), [
    'newPidTotal', 'newImages', 'completeWorks', 'partialWorks',
  ]);
  assert.deepEqual(cards.map((node) => node.componentOptions.propsData.size ?? 'normal'), [
    'primary', 'primary', 'normal', 'normal',
  ]);
  assert.deepEqual(cards.map((node) => node.componentOptions.propsData.kind), [
    'pixiv', 'pixiv', 'pixiv', 'pixiv',
  ]);
  assert.equal(cardValue(cards[0].componentOptions.propsData.kpi), '7 个');
  assert.equal(cardValue(cards[1].componentOptions.propsData.kpi), '12 张');
  assert.equal(cardValue(cards[2].componentOptions.propsData.kpi), '5 个');
  assert.equal(cardValue(cards[3].componentOptions.propsData.kpi), '2 个');
  assert.equal(cards[0].componentOptions.propsData.kpi.label, '新增PID合计');
  assert.equal(cards[1].componentOptions.propsData.kpi.label, '新收录图片');
});

test('219 合计任一未知则合计未知，不以部分和冒充；P 未参与时不渲染主层', () => {
  const partial = { newPidTotal: null, newImages: 3, completeWorks: 4, partialWorks: null };
  const { tree } = renderSfc(pixivCards(partial), { pixiv: partial });
  const cards = componentsOf(tree, 'KpiCard');
  assert.equal(cardValue(cards[0].componentOptions.propsData.kpi), RESULTS_UNKNOWN);
  assert.equal(cardValue(cards[1].componentOptions.propsData.kpi), '3 张');
  assert.equal(cardValue(cards[3].componentOptions.propsData.kpi), RESULTS_UNKNOWN);

  const absent = renderSfc(pixivCards(null), { pixiv: null }).tree;
  assert.equal(byTestId(absent, 'pixiv-kpi').length, 0);
});
