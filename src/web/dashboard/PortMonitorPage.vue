<template>
  <div class="pm" data-testid="port-monitor-page">
    <p v-if="loadState !== 'ready'" class="pm__other-message" role="status">
      {{ loadState === 'loading' ? '正在读取端口…' : '端口更新失败' }}
    </p>
    <transition :name="transitionName" mode="out-in">
      <div v-if="activeSource === 'P'" key="P" class="pm__gridwrap" data-testid="port-monitor-pixiv">
        <SitePortGrid source="P" :cards="pixiv" :draft="draft" @change="reload" />
      </div>
      <div v-else-if="activeSource === 'other'" key="other" class="pm__gridwrap" data-testid="port-monitor-other-cards">
        <SitePortGrid :cards="other" />
      </div>
      <div v-else :key="activeSource" class="pm__gridwrap" data-testid="port-monitor-other-cards">
        <SitePortGrid :source="activeSource"
          :cards="other.filter(view => view.source === activeSource)" :draft="draft" @change="reload" />
      </div>
    </transition>
  </div>
</template>

<script>
import { observeDashboard } from './refresh.js';
import { fetchPortAccounts } from '../api.js';
import { sitePortKey } from '../../shared/site-egress.js';
import SitePortGrid from './SitePortGrid.vue';
import { getPanelUi, onCrawlChanged } from '../shell/store.js';

export default {
  name: 'PortMonitorPage',
  components: { SitePortGrid },
  props: {
    activeSource: { type: String, default: 'P' },
    transitionName: { type: String, default: 'site-next' },
  },
  provide() {
    let batch;
    return {
      readPortSnapshot(source, port) {
        if (!batch) {
          batch = fetchPortAccounts();
          queueMicrotask(() => { batch = null; });
        }
        return batch.then(accounts => accounts[sitePortKey(source, port)]);
      },
    };
  },
  data() {
    return {
      pixiv: [], other: [], sources: [], draft: null, loadState: 'loading',
    };
  },
  computed: {
    eventPorts() {
      return getPanelUi().portExpanded.map(key => String(key).split(':').at(-1)).join(',');
    },
    siteTabs() {
      if (this.sources.length) return ['P', ...this.sources];
      if (this.other.length) return ['P', 'other'];
      return ['P'];
    },
  },
  watch: {
    eventPorts: 'reload',
    siteTabs: {
      immediate: true,
      handler(list) {
        this.$emit('sources', list);
      },
    },
  },
  mounted() {
    this.refresh = observeDashboard(this.load, onCrawlChanged);
  },
  beforeDestroy() {
    this.refresh.stop();
  },
  methods: {
    reload() {
      this.refresh.now();
    },
    async load(signal) {
      try {
        const response = await fetch('/api/dashboard/ports', { signal, headers: { 'X-Event-Ports': this.eventPorts } });
        if (!response.ok) throw new Error(response.status);
        const data = await response.json();
        this.sources = (data.sources ?? []).filter(source => source !== 'P');
        this.draft = data.draft;
        this.pixiv = data.pixiv;
        this.other = data.other;
        this.loadState = 'ready';
      } catch {
        this.loadState = 'failed';
      }
    },
  },
};
</script>

<style scoped>
.pm {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.pm__gridwrap {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.pm__other-message {
  margin: 0;
  opacity: 0.7;
  font-size: var(--dash-control-size);
}
.site-next-enter-active,
.site-next-leave-active,
.site-prev-enter-active,
.site-prev-leave-active {
  transition: opacity var(--dash-motion, 160ms) ease, transform var(--dash-motion, 160ms) ease;
}
.site-next-enter {
  opacity: 0;
  transform: translateY(12px);
}
.site-next-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
.site-prev-enter {
  opacity: 0;
  transform: translateY(-12px);
}
.site-prev-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
@media (prefers-reduced-motion: reduce) {
  .site-next-enter-active,
  .site-next-leave-active,
  .site-prev-enter-active,
  .site-prev-leave-active {
    transition: none;
  }
}
</style>
