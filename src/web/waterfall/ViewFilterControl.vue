<template>
  <!-- G115 / R-18 / R-21：右下角仅保留筛选胶囊，切换沿用 seq 653 的保存与回顶。 -->
  <div class="wf-filter" data-testid="view-filter-control">
    <button
      type="button"
      class="wf-filter__capsule white--text"
      :class="isStrict ? 'red darken-3' : 'grey darken-2'"
      data-testid="filter-mode"
      @click="$emit('change', isStrict ? mode.lenient : mode.strict)"
    >{{ isStrict ? '仅看未下载' : '仅排除已下载' }}</button>
  </div>
</template>

<script>
import { STRICT_MODE } from '../../shared/display-prefs.js';

export default {
  name: 'ViewFilterControl',
  props: {
    strict: { type: String, default: '' },
  },
  data: () => ({ mode: STRICT_MODE }),
  computed: {
    isStrict() {
      return this.strict === this.mode.strict;
    },
  },
};
</script>

<style scoped>
.wf-filter {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 10;
  display: flex;
}
.wf-filter__capsule {
  padding: 4px 12px;
  border: 0;
  border-radius: 20px;
  font-size: 13px;
  cursor: pointer;
}
</style>
