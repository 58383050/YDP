<template>
  <!-- 341/431/436/438/452—455：整批次可信三卡总览。
       宽屏三卡等宽 1:1:1、零间距、两条 1px 竖分隔线；窄屏固定顺序纵向三行、两条横线。
       组合最外周仅一圈共享轻量外边框（四角沿用既有卡片圆角），内线保持低对比细线。
       437：三卡只展示统计，无点击下钻/跳转/自动展开。
       445—448/451：存在可信核实时间才显示辅助行（右对齐、无专用分隔线），否则整行隐藏。 -->
  <section
    class="bkc"
    data-testid="batch-kpi"
    :data-narrow="narrow ? '1' : '0'"
    :style="cssVars"
  >
    <div class="bkc__cards">
      <div v-for="card in cards" :key="card.key" class="bkc__cell">
        <KpiCard :kpi="card" :flash="flash[card.key] === true" :narrow="narrow" />
      </div>
    </div>
    <!-- 243-05/SR-B06 + 445/448：范围/口径/来源 与「最近核实」共占一条紧凑辅助行，
         复用既有辅助行构件（小字号/淡色/同 padding），不新造视觉、不新增整行高度。
         meta 单行不换行、超长省略，完整文案在 title；无数据由 metaText 给未知文案而非空白/0；
         scope.batchId 只在载荷、不进可见文案，守 444/G465。 -->
    <div class="bkc__aux">
      <div class="bkc__meta" data-testid="batch-kpi-meta" :title="metaText">{{ metaText }}</div>
      <div v-if="verifiedText" class="bkc__verified" data-testid="batch-kpi-verified">{{ verifiedText }}</div>
    </div>
  </section>
</template>

<script>
import KpiCard from './KpiCard.vue';
import tokens from '../shell/tokens.json';
import { KPI_LABELS, RESULTS_VERIFIED_PREFIX, RESULTS_META } from './labels.js';
import { formatVerifiedAt } from './format.js';

// 435/431/323：三卡名称/单位复用 seq 323 配置（KPI_LABELS 唯一表示）。
// 顺序唯一权威＝服务端下发序列（results.js / task-view.js），本组件按到达顺序渲染、不重排。
const NARROW_WIDTH = 560;

export default {
  name: 'BatchKpiCards',
  components: { KpiCard },
  props: {
    kpis: { type: Array, default: () => [] },
    verifiedAt: { type: Number, default: null },
    scope: { type: Object, default: null },
    caliber: { type: String, default: null },
    sources: { type: Array, default: () => [] },
  },
  data() {
    return { flash: {}, narrow: false, lastValues: {} };
  },
  computed: {
    cards() {
      return this.kpis.map((kpi) => ({
        key: kpi.key,
        label: KPI_LABELS[kpi.key].label,
        unit: KPI_LABELS[kpi.key].unit,
        value: kpi.value,
      }));
    },
    verifiedText() {
      const text = formatVerifiedAt(this.verifiedAt);
      return text == null ? null : `${RESULTS_VERIFIED_PREFIX}${text}`;
    },
    // 243-05/SR-B06：范围/口径/来源紧凑一行。scope/caliber 缺位、sources 为空时各自如实给未知，
    // 不编造合计、不以 0 或空白冒充；三项文案只从 RESULTS_META 取（单一表示）。
    metaText() {
      const scopeText = this.scope == null
        ? RESULTS_META.scopeUnknown
        : RESULTS_META.scopeText(this.scope.roundId, this.scope.taskScopes);
      const caliberText = this.caliber == null ? RESULTS_META.caliberUnknown : this.caliber;
      const sourcesText = this.sources.length === 0 ? RESULTS_META.sourcesUnknown : this.sources.join('、');
      return [
        `${RESULTS_META.scopeLabel}：${scopeText}`,
        `${RESULTS_META.caliberLabel}：${caliberText}`,
        `${RESULTS_META.sourcesLabel}：${sourcesText}`,
      ].join(RESULTS_META.join);
    },
    cssVars() {
      const dark = this.$vuetify.theme.dark;
      return {
        '--kpi-outer': dark ? tokens.results.kpiOuterBorderDark : tokens.results.kpiOuterBorderLight,
        '--kpi-line': tokens.results.kpiDividerWidthPx + 'px',
      };
    },
  },
  watch: {
    kpis: {
      handler() {
        // 441/450：只对真实值发生变化的那张卡触发一次 150ms 高亮；高亮未结束时再变只换值、
        // 不重启计时（timer 已存在则不复位）。
        for (const card of this.cards) {
          const before = this.lastValues[card.key];
          const changed = before !== undefined && before !== card.value;
          this.$set(this.lastValues, card.key, card.value);
          if (!changed) continue;
          this.$set(this.flash, card.key, true);
          if (this.timers == null) this.timers = {};
          if (this.timers[card.key] != null) continue;
          this.timers[card.key] = setTimeout(() => {
            this.timers[card.key] = null;
            this.$set(this.flash, card.key, false);
          }, tokens.results.kpiHighlightMs);
        }
      },
      deep: true,
    },
  },
  created() {
    for (const card of this.cards) this.lastValues[card.key] = card.value;
    this.timers = {};
  },
  mounted() {
    // 436/438：按可用宽度判定窄屏纵排（不写死视口断点，随 S04 内容区实测宽度）。
    this.measure();
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => this.measure());
      this.observer.observe(this.$el);
    } else {
      window.addEventListener('resize', this.measure);
    }
  },
  beforeDestroy() {
    if (this.observer != null) this.observer.disconnect();
    else window.removeEventListener('resize', this.measure);
    for (const key of Object.keys(this.timers ?? {})) {
      if (this.timers[key] != null) clearTimeout(this.timers[key]);
    }
  },
  methods: {
    measure() {
      this.narrow = (this.$el?.clientWidth ?? 0) < NARROW_WIDTH;
    },
  },
};
</script>

<style scoped>
/* 452-09/454-08：共享外框只包围三 KPI 卡，不包围下方「最近核实」辅助行。 */
.bkc__cards {
  border: var(--kpi-line) solid var(--kpi-outer);
  border-radius: var(--dash-radius);
  overflow: hidden;
  display: flex;
  gap: 0;
}
.bkc__cell {
  flex: 1 1 0;
  min-width: 0;
}
/* 431/453：宽屏相邻两处 1px 竖线，零间距。 */
.bkc__cell + .bkc__cell {
  border-left: var(--kpi-line) solid var(--dash-border);
}
/* 436：窄屏固定顺序纵向三行，相邻改两条横线，仍零间距。 */
.bkc[data-narrow='1'] .bkc__cards {
  flex-direction: column;
}
.bkc[data-narrow='1'] .bkc__cell + .bkc__cell {
  border-left: 0;
  border-top: var(--kpi-line) solid var(--dash-border);
}
/* 445/448/451：辅助行淡色、与三卡间不新增分隔线。范围/口径/来源 与「最近核实」同处一行，
   由该行既有 padding 撑高（与改前一致，不新增整行高度，画师组 offsetTop 不变）。 */
.bkc__aux {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--dash-control-size);
  opacity: 0.7;
}
/* 445/448/451：整行高度由「最近核实」既有 padding 撑起（与改前完全一致，范围/口径/来源
   并入本行不新增整行高度，画师组 offsetTop 不变）；核实时间缺席时本行随之变矮（447）。 */
.bkc__verified {
  flex: 0 0 auto;
  text-align: right;
  padding: 4px 8px;
}
/* 243-05/SR-B06：范围/口径/来源紧凑一行，单行不换行、超长省略（完整文案由 title 提供），
   自身不额外撑高整行；复用同类构件（辅助行同源的小字号/淡色）。 */
.bkc__meta {
  flex: 1 1 0;
  min-width: 0;
  padding: 0 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
