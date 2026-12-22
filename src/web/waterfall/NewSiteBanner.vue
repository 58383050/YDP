<template>
  <div v-if="active" class="new-site-banner new-site-banner--active" role="status" data-testid="new-site-mode-bar">
    <span class="new-site-banner__text">
      仅看新站图（含完整相似簇）
      <template v-if="hasNewerArrival"> · 又有新站图入流</template>
    </span>
    <div class="new-site-banner__actions">
      <button
        type="button"
        class="yd-action"
        data-testid="new-site-ack-exit"
        :disabled="busy || watermark == null"
        @click="$emit('ack-exit')"
      >标记本批已看并退出</button>
      <button
        type="button"
        class="yd-action"
        data-testid="new-site-exit"
        :disabled="busy"
        @click="$emit('exit')"
      >退出新站视图</button>
    </div>
  </div>
  <div v-else-if="summary" class="new-site-banner" role="status" data-testid="new-site-banner">
    <span class="new-site-banner__text">
      新站点刚入流 {{ summary.count }} 张作品（来源：{{ sourceText }}）
    </span>
    <div class="new-site-banner__actions">
      <button
        type="button"
        class="yd-action"
        data-testid="new-site-enter"
        :disabled="busy"
        @click="$emit('enter')"
      >只看新站图</button>
      <button
        type="button"
        class="yd-action"
        data-testid="new-site-refresh"
        :disabled="busy"
        @click="$emit('refresh-all')"
      >刷新全部</button>
      <button
        type="button"
        class="yd-action"
        data-testid="new-site-ack"
        :disabled="busy"
        @click="$emit('ack')"
      >标为已看</button>
    </div>
  </div>
</template>

<script>
import { formatSourceList } from './new-site-api.js';

export default {
  name: 'NewSiteBanner',
  props: {
    summary: { type: Object, default: null },
    active: { type: Boolean, default: false },
    watermark: { type: Number, default: null },
    busy: { type: Boolean, default: false },
  },
  computed: {
    sourceText() {
      return formatSourceList(this.summary?.sources) || '新站';
    },
    hasNewerArrival() {
      return Boolean(
        this.active
        && this.summary
        && this.watermark != null
        && this.summary.maxReleasedAt > this.watermark,
      );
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
