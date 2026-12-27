<template>
  <div v-if="active" class="new-site-banner new-site-banner--active" role="status" data-testid="new-site-mode-bar">
    <span class="new-site-banner__text">{{ activeLabel }}</span>
    <div class="new-site-banner__actions">
      <button
        type="button"
        class="yd-action"
        data-testid="new-site-exit"
        @click="$emit('return-all')"
      >返回全部</button>
    </div>
  </div>
  <div v-else-if="summary" class="new-site-banner" role="status" data-testid="new-site-banner">
    <span class="new-site-banner__text">
      新站（{{ sourceText }}）刚入流 {{ summary.count }} 张作品
    </span>
    <div class="new-site-banner__actions">
      <button
        type="button"
        class="yd-action"
        data-testid="new-site-enter"
        @click="$emit('enter')"
      >只看新站</button>
      <button
        type="button"
        class="yd-action"
        data-testid="new-site-show-all"
        @click="$emit('show-all')"
      >显示全部</button>
    </div>
  </div>
</template>

<script>
import { formatSourceList } from './new-site-api.js';

export default {
  name: 'NewSiteBanner',
  props: {
    summary: { type: Object, default: null },
    sources: { type: Array, default: () => [] },
    active: { type: Boolean, default: false },
  },
  computed: {
    sourceText() {
      return formatSourceList(this.summary?.sources) || '新站';
    },
    activeSourceText() {
      return formatSourceList(this.sources?.length ? this.sources : this.summary?.sources);
    },
    activeLabel() {
      return this.activeSourceText ? `仅看新站（${this.activeSourceText}）` : '仅看新站';
    },
  },
};
</script>

<style scoped>
.new-site-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 0 0 8px;
  padding: 6px 10px;
  border: 1px solid currentColor;
  border-radius: var(--wf-radius, 4px);
  font-size: 13px;
}
.new-site-banner--active {
  font-weight: 500;
}
.new-site-banner__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
