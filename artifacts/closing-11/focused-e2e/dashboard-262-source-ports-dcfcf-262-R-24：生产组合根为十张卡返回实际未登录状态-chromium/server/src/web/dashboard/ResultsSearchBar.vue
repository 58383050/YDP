<template>
  <!-- 348/349/356/357：成果页专属画师搜索框，独占一行可用宽度。
       键入即时筛选（349：无回车/无提交按钮）；清空即时恢复（349）；无匹配空态由列表位置承载（356）。 -->
  <div class="rsb" data-testid="results-search-bar">
    <input
      class="rsb__input"
      data-testid="results-search"
      type="search"
      autocomplete="off"
      :value="value"
      :placeholder="placeholder"
      @input="$emit('input', $event.target.value)"
    />
    <button
      v-if="value !== ''"
      type="button"
      class="rsb__clear"
      data-testid="results-search-clear"
      @click="$emit('clear')"
    >{{ clearLabel }}</button>
  </div>
</template>

<script>
import { RESULTS_SEARCH_PLACEHOLDER, RESULTS_SEARCH_CLEAR } from './labels.js';

export default {
  name: 'ResultsSearchBar',
  props: {
    value: { type: String, default: '' },
  },
  data() {
    return { placeholder: RESULTS_SEARCH_PLACEHOLDER, clearLabel: RESULTS_SEARCH_CLEAR };
  },
};
</script>

<style scoped>
.rsb {
  display: flex;
  align-items: center;
  gap: var(--dash-gap);
  width: 100%;
}
.rsb__input {
  flex: 1 1 auto;
  min-width: 0;
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 5px 8px;
}
.rsb__clear {
  flex: 0 0 auto;
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 4px 8px;
  cursor: pointer;
}
</style>
