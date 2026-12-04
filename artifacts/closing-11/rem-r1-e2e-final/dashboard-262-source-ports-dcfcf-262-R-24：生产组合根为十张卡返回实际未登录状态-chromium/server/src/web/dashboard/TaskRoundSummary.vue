<template>
  <!-- 320—325/432：「最近一轮成果」整轮可信汇总。三个固定重点指标卡在上（零间距连续布局、
       竖线分隔），缺可靠数据仍保留卡位显示未知/待核实、不填 0；其余指标统一纵向列表在下，
       不设类别分组标题。KPI 口径唯一来源＝task-state.js kpiDisplay。 -->
  <div class="trs" data-testid="task-round-summary">
    <div class="trs__kpis" data-testid="task-summary-kpis">
      <div
        v-for="k in kpis"
        :key="k.key"
        class="trs__kpi"
        data-testid="task-kpi"
        :data-kpi="k.key"
      >
        <span class="trs__kpi-label">{{ k.label }}</span>
        <span class="trs__kpi-value" data-testid="task-kpi-value">
          {{ k.text }}<small v-if="k.showUnit"> {{ k.unit }}</small>
        </span>
      </div>
    </div>
    <div class="trs__rows">
      <div
        v-for="r in rows"
        :key="r.key"
        class="trs__row"
        data-testid="task-summary-row"
        :data-row="r.key"
      >
        <span class="trs__row-label">{{ r.label }}</span>
        <span class="trs__row-value">{{ r.text }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import { kpiDisplay } from './task-state.js';
import { KPI_LABELS, SUMMARY_ROW_LABELS, TASK_UNKNOWN, SUMMARY_BOOL } from './labels.js';

export default {
  name: 'TaskRoundSummary',
  props: {
    // task-view.js lastRound.summary：{ kpis:[{key,value}], rows:[{key,value}] }
    summary: { type: Object, default: () => ({ kpis: [], rows: [] }) },
  },
  computed: {
    // 321/322/323/432：三固定 KPI 卡位；缺可信数（value===null）保留卡位显示未知/待核实，不填 0。
    kpis() {
      const raw = this.summary.kpis ?? [];
      const known = new Map(raw.map((k) => [k.key, k.value != null]));
      return kpiDisplay(raw, KPI_LABELS).map((k) => ({ ...k, showUnit: known.get(k.key) === true }));
    },
    // 325：其余完整指标平铺纵列，不分组标题；布尔「汇总可信」用短词、未知如实显示。
    rows() {
      return (this.summary.rows ?? []).map((r) => ({
        key: r.key,
        label: SUMMARY_ROW_LABELS[r.key] ?? r.key,
        text: this.rowValue(r.value),
      }));
    },
  },
  methods: {
    rowValue(v) {
      if (v == null) return TASK_UNKNOWN;
      if (typeof v === 'boolean') return v ? SUMMARY_BOOL.yes : SUMMARY_BOOL.no;
      return String(v);
    },
  },
};
</script>

<style scoped>
.trs {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  /* 324：以本组件可用宽度（＝右侧可用区域）为查询容器，不取视口宽度。 */
  container-type: inline-size;
}
/* 432：三重点指标卡零间距相接＋竖线分隔（不另起独立边框卡、不缩字）。 */
.trs__kpis {
  display: flex;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  overflow: hidden;
}
.trs__kpi {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--dash-gap);
}
.trs__kpi + .trs__kpi {
  border-left: 1px solid var(--dash-border);
}
.trs__kpi-label {
  font-size: var(--dash-control-size);
  opacity: 0.8;
}
.trs__kpi-value {
  font-weight: 600;
  word-break: break-all;
}
.trs__kpi-value small {
  font-weight: 400;
  opacity: 0.8;
}
.trs__rows {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.trs__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dash-gap);
  font-size: var(--dash-control-size);
}
.trs__row-label {
  opacity: 0.8;
  min-width: 128px;
}
/* 324：可用区域（非视口）变窄时三 KPI 逐张纵向排列——查 .trs 的 inline-size，
   容器是 .trs__kpis 的祖先；不另留视口查询做双保险。 */
@container (max-width: 640px) {
  .trs__kpis {
    flex-direction: column;
  }
  .trs__kpi + .trs__kpi {
    border-left: 0;
    border-top: 1px solid var(--dash-border);
  }
}
</style>
