<template>
  <!-- 362—377：来源筛选。标题行「抓取来源」＋右侧已选计数（374/376）；按钮区独占下一行、
       随宽度自动换行（369/371/375）、不限最大高度、无内部滚动（372）。
       366/367：首次默认「全部来源」；「全部」与具体来源互斥。 -->
  <div class="rsf" data-testid="results-source-filter">
    <div class="rsf__head">
      <span class="rsf__title">{{ title }}</span>
      <span class="rsf__count" data-testid="results-source-count">{{ countText }}</span>
    </div>
    <div class="rsf__chips">
      <button
        type="button"
        class="rsf__chip"
        :class="{ 'rsf__chip--on': allSelected }"
        data-testid="results-source-all"
        :aria-pressed="allSelected ? 'true' : 'false'"
        @click="$emit('select-all')"
      >{{ allLabel }}</button>
      <button
        v-for="option in options"
        :key="option.key"
        type="button"
        class="rsf__chip"
        :class="{ 'rsf__chip--on': !allSelected && selected.includes(option.key) }"
        :data-testid="`results-source-${option.key}`"
        :aria-pressed="!allSelected && selected.includes(option.key) ? 'true' : 'false'"
        @click="$emit('toggle', option.key)"
      >{{ option.label }}</button>
    </div>
  </div>
</template>

<script>
import { RESULTS_SOURCE_TITLE, RESULTS_ALL_SOURCES, RESULTS_SELECTED_COUNT } from './labels.js';

export default {
  name: 'ResultsSourceFilter',
  props: {
    options: { type: Array, default: () => [] }, // [{ key, label }]
    selected: { type: Array, default: () => [] },
    allSelected: { type: Boolean, default: true },
  },
  data() {
    return { title: RESULTS_SOURCE_TITLE, allLabel: RESULTS_ALL_SOURCES };
  },
  computed: {
    // 373/376：全部选中显示「全部来源」；具体来源显示已选数量（「全部」不计入）。
    countText() {
      return this.allSelected ? RESULTS_ALL_SOURCES : RESULTS_SELECTED_COUNT(this.selected.length);
    },
  },
};
</script>

<style scoped>
.rsf {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
}
.rsf__head {
  display: flex;
  align-items: baseline;
  gap: var(--dash-gap);
  flex-wrap: wrap; /* 375：宽度不足时数量提示自动换行，不缩写不截断 */
}
.rsf__title {
  font-size: var(--dash-control-size);
  font-weight: 600;
}
.rsf__count {
  font-size: var(--dash-control-size);
  opacity: 0.75;
}
.rsf__chips {
  display: flex;
  flex-wrap: wrap; /* 371：随可用宽度换行展示全部来源，不单行横向滚动 */
  gap: 4px;
  /* 372：不设最大高度、无内部滚动 */
}
.rsf__chip {
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 3px 8px;
  cursor: pointer;
}
.rsf__chip--on {
  border-color: var(--dash-primary);
  color: var(--dash-primary);
}
</style>
