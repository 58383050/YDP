<template>
  <!-- 219（SC03=A）：P 本轮抓取成果主展示层——新增PID合计与新收录图片优先突出；
       完整/部分新增 PID 在邻近次级位置清楚可见（名称/单位明确，不隐藏）。
       只呈现 P 的真实统计，不跨来源混合求和、不混入 Y 游标或下载计数。
       卡构件复用 KpiCard（同一视觉构件），本组件只负责归属与层级。 -->
  <section
    v-if="pixiv"
    ref="root"
    class="pkc"
    data-testid="pixiv-kpi"
    :data-narrow="narrow ? '1' : '0'"
    :style="cssVars"
  >
    <div class="pkc__row pkc__row--primary">
      <div v-for="card in primary" :key="card.key" class="pkc__cell" data-tier="primary">
        <KpiCard kind="pixiv" size="primary" :kpi="card" :narrow="narrow" />
      </div>
    </div>
    <div class="pkc__row pkc__row--secondary">
      <div v-for="card in secondary" :key="card.key" class="pkc__cell" data-tier="secondary">
        <KpiCard kind="pixiv" :kpi="card" :narrow="narrow" />
      </div>
    </div>
  </section>
</template>

<script>
import KpiCard from './KpiCard.vue';
import tokens from '../shell/tokens.json';
import { PIXIV_KPI_LABELS } from './pixiv-kpi-labels.js';

const NARROW_WIDTH = 560;

export default {
  name: 'PixivKpiCards',
  components: { KpiCard },
  props: {
    // results.js overview.pixiv：{ newPidTotal, newImages, completeWorks, partialWorks } 或 null。
    pixiv: { type: Object, default: null },
  },
  data() {
    return { narrow: false };
  },
  computed: {
    primary() {
      return ['newPidTotal', 'newImages'].map((key) => this.cardOf(key));
    },
    secondary() {
      return ['completeWorks', 'partialWorks'].map((key) => this.cardOf(key));
    },
    cssVars() {
      const dark = this.$vuetify.theme.dark;
      return {
        '--pkc-outer': dark ? tokens.results.kpiOuterBorderDark : tokens.results.kpiOuterBorderLight,
        '--pkc-line': `${tokens.results.kpiDividerWidthPx}px`,
      };
    },
  },
  mounted() {
    this.attach();
  },
  beforeDestroy() {
    this.detach();
  },
  watch: {
    // 219/F-05：初次挂载可能没有 P 数据（根节点是注释占位，$refs.root 为空）；
    // 数据到达后再接观测，否则既会 observe 注释节点抛异常，也永远量不到真实宽度。
    pixiv(value) {
      if (value == null) {
        this.detach();
        return;
      }
      this.$nextTick(() => this.attach());
    },
  },
  methods: {
    attach() {
      const el = this.$refs.root;
      if (el == null || this.observer != null || this.listening) return;
      this.measure();
      if (typeof ResizeObserver !== 'undefined') {
        this.observer = new ResizeObserver(() => this.measure());
        this.observer.observe(el);
      } else {
        this.listening = true;
        window.addEventListener('resize', this.measure);
      }
    },
    detach() {
      if (this.observer != null) {
        this.observer.disconnect();
        this.observer = null;
      }
      if (this.listening) {
        window.removeEventListener('resize', this.measure);
        this.listening = false;
      }
    },
    cardOf(key) {
      const meta = PIXIV_KPI_LABELS[key];
      return { key, label: meta.label, unit: meta.unit, value: this.pixiv[key] };
    },
    measure() {
      const width = this.$refs.root?.clientWidth ?? 0;
      this.narrow = width > 0 && width < NARROW_WIDTH;
    },
  },
};
</script>

<style scoped>
/* 复用批次总览同一套构件参数：一圈共享外边框、卡间 1px 细线、既有圆角与间距。 */
.pkc {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  border: var(--pkc-line) solid var(--pkc-outer);
  border-radius: var(--dash-radius);
  overflow: hidden;
}
.pkc__row {
  display: flex;
  gap: 0;
}
.pkc__cell {
  flex: 1 1 0;
  min-width: 0;
}
.pkc__row--secondary {
  border-top: var(--pkc-line) solid var(--dash-border);
  opacity: 0.9;
}
.pkc__cell + .pkc__cell {
  border-left: var(--pkc-line) solid var(--dash-border);
}
.pkc[data-narrow='1'] .pkc__row {
  flex-direction: column;
}
.pkc[data-narrow='1'] .pkc__cell + .pkc__cell {
  border-left: 0;
  border-top: var(--pkc-line) solid var(--dash-border);
}
</style>
