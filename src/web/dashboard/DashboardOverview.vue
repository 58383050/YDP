<template>
  <section class="overview elevation-2" data-testid="dashboard-overview" aria-label="抓取总览">
    <template v-if="snapshot">
      <span v-for="(label, key) in labels" :key="key">
        {{ label }} <strong class="nf-badge">{{ snapshot[key] }}</strong>
      </span>
      <span class="updated">更新于 {{ formatTime(snapshot.asOf) }}</span>
    </template>
    <span v-if="failed" role="status">总览更新失败</span>
    <span v-else-if="!snapshot" role="status">正在读取抓取总览…</span>
  </section>
</template>

<script>
import { onCrawlChanged } from '../shell/store.js';
import { formatTime } from './labels.js';
import { observeDashboard } from './refresh.js';

export default {
  name: 'DashboardOverview',
  data: () => ({
    labels: { managed: '托管画师', tasks: '累计任务', running: '抓取中', queued: '排队', yielding: '让位', done: '已完成', failed: '失败' },
    snapshot: null,
    failed: false,
  }),
  mounted() {
    this.refresh = observeDashboard(this.load, onCrawlChanged);
  },
  beforeDestroy() {
    this.refresh.stop();
  },
  methods: {
    formatTime,
    async load(signal) {
      try {
        const response = await fetch('/api/dashboard/overview', { signal });
        if (!response.ok) throw new Error(response.status);
        this.snapshot = await response.json();
        this.failed = false;
      } catch {
        this.failed = true;
      }
    },
  },
};
</script>

<style scoped>
.overview {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--dash-gap) calc(2 * var(--dash-gap));
  background: var(--dash-surface);
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: var(--dash-gap);
  font-size: var(--dash-body-size);
  font-variant-numeric: tabular-nums;
}
.overview > span { white-space: nowrap; }
.updated {
  opacity: .8;
  margin-inline-start: auto;
  font-size: var(--dash-control-size);
}
</style>
