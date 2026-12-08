<template>
  <!-- 431/436—443/449/452—455：单张批次 KPI 卡。数值+单位在上（同行紧邻）、指标名称在下，
       整卡内容水平居中；不可信数值显示「未知/待核实」且不附单位（未知不以 0 代）。 -->
  <div
    class="kc"
    :class="{ 'kc--flash': flash, 'kc--narrow': narrow }"
    :data-key="kpi.key"
    :data-size="size"
    :data-testid="`${kind}-kpi-card`"
  >
    <div class="kc__value" :data-testid="`${kind}-kpi-value`">{{ display }}</div>
    <div class="kc__label" :data-testid="`${kind}-kpi-label`">{{ kpi.label }}</div>
  </div>
</template>

<script>
import { formatCount } from './format.js';
import { RESULTS_UNKNOWN } from './labels.js';

export default {
  name: 'KpiCard',
  props: {
    kpi: { type: Object, required: true }, // { key, label, unit, value }
    flash: { type: Boolean, default: false },
    narrow: { type: Boolean, default: false },
    // 219：同一张卡构件供批次总览与 P 成果主展示层复用；只改归属与字号，不另造卡。
    kind: { type: String, default: 'batch' },
    size: { type: String, default: 'normal' },
  },
  computed: {
    // 439/442：数值与单位同一行紧邻；未知态只显示「未知/待核实」、不附单位。
    display() {
      if (this.kpi.value == null) return RESULTS_UNKNOWN;
      return `${formatCount(this.kpi.value)} ${this.kpi.unit}`;
    },
  },
};
</script>

<style scoped>
.kc {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 10px 8px;
  min-width: 0;
  /* 441/450：真实数值变化的轻微高亮只换底色，不重启/不改变宽高。 */
  transition: background-color var(--dash-motion) ease-out;
}
.kc--flash {
  background: var(--dash-surface);
}
.kc__value {
  font-size: 22px;
  font-weight: 600;
  line-height: 1.2;
  /* 449：极端值允许换行兜底，不截位/不藏逗号/不横向溢出。 */
  overflow-wrap: anywhere;
}
.kc[data-size='primary'] .kc__value {
  font-size: 28px;
}
/* 449：窄屏且整数过长时优先有下限地缩小字号，保持数值与单位同行。 */
.kc--narrow .kc__value {
  font-size: clamp(13px, 3.4vw, 20px);
}
.kc__label {
  font-size: var(--dash-control-size);
  opacity: 0.8;
  margin-top: 2px;
}
</style>
