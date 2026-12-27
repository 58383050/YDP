<template>
  <div class="dp" :style="cssVars" data-testid="dashboard-page">
    <DashboardTabs :tabs="siteTabs" :active="tab" @select="select" />
    <div ref="body" class="dp__body" data-testid="dashboard-body" @scroll.capture="onBodyScroll" @wheel="onBodyWheel">
      <PortMonitorPage :active-source="tab" :transition-name="transitionName" @sources="onSources" />
    </div>
  </div>
</template>

<script>
import DashboardTabs from './DashboardTabs.vue';
import PortMonitorPage from './PortMonitorPage.vue';
import { OTHER_GROUP } from './labels.js';
import tokens from '../shell/tokens.json';
import { getPanelUi, setDashboardScroll } from '../shell/store.js';

const DEFAULT_TAB = 'P';
const WHEEL_SWITCH_COOLDOWN_MS = 500;
const WHEEL_EDGE_THRESHOLD = 240;
const WHEEL_EDGE_RESET_MS = 400;

export default {
  name: 'DashboardPage',
  components: { DashboardTabs, PortMonitorPage },
  props: {
    route: { type: Object, default: () => ({ page: 'dashboard' }) },
  },
  data() {
    return {
      tab: DEFAULT_TAB,
      sources: [DEFAULT_TAB],
      transitionName: 'site-next',
      lastWheelSwitchAt: 0,
      wheelEdgeDelta: 0,
      lastWheelEdgeAt: 0,
    };
  },
  watch: {
    'ui.runGeneration'() {
      this.tab = DEFAULT_TAB;
    },
  },
  computed: {
    ui() {
      return getPanelUi();
    },
    siteTabs() {
      return this.sources.map(key => ({ key, label: key === 'other' ? OTHER_GROUP : key }));
    },
    cssVars() {
      const palette = this.$vuetify.theme.dark ? tokens.colors.dark : tokens.colors.light;
      return {
        '--dash-border': palette.border,
        '--dash-surface': palette.surface,
        '--dash-primary': palette.primary,
        '--dash-gap': `${tokens.layout.gapPx}px`,
        '--dash-radius': `${tokens.layout.radiusPx}px`,
        '--dash-motion': `${tokens.layout.motionMs}ms`,
        '--dash-body-size': `${tokens.layout.bodyFontSizePx}px`,
        '--dash-control-size': `${tokens.layout.controlFontSizePx}px`,
        '--dash-appbar': `${tokens.layout.appBarHeightPx}px`,
        '--dash-body-max': `calc(100vh - ${tokens.layout.appBarHeightPx}px - ${tokens.layout.gapPx * 2}px)`,
      };
    },
  },
  created() {
    const listeners = new Set();
    this.scrollHub = {
      scrollSource: null,
      scrollTop: 0,
      addEventListener: (type, cb) => { if (type === 'scroll') listeners.add(cb); },
      removeEventListener: (type, cb) => { if (type === 'scroll') listeners.delete(cb); },
    };
    this.trackScroll = (target) => {
      this.scrollHub.scrollSource = target;
      this.scrollHub.scrollTop = target.scrollTop;
      for (const cb of listeners) cb();
    };
  },
  mounted() {
    this.tab = DEFAULT_TAB;
    this.$nextTick(() => this.restoreScroll(this.tab));
  },
  beforeDestroy() {
    this.saveScroll(this.tab);
  },
  methods: {
    getScrollContainer() {
      return this.scrollHub;
    },
    onBodyScroll(e) {
      this.trackScroll(e.target);
    },
    onBodyWheel(e) {
      if (e.ctrlKey || !e.deltaY || this.sources.length <= 1) return;
      const body = this.$refs.body;
      if (!body) return;
      const now = Date.now();
      if (now - this.lastWheelSwitchAt < WHEEL_SWITCH_COOLDOWN_MS) {
        this.wheelEdgeDelta = 0;
        return;
      }
      const idx = this.sources.indexOf(this.tab);
      if (idx < 0) return;
      const atBottom = body.scrollTop + body.clientHeight >= body.scrollHeight - 1;
      const atTop = body.scrollTop <= 1;
      const goingNext = e.deltaY > 0 && atBottom && idx < this.sources.length - 1;
      const goingPrev = e.deltaY < 0 && atTop && idx > 0;
      if (!goingNext && !goingPrev) {
        this.wheelEdgeDelta = 0;
        return;
      }
      e.preventDefault();
      if (now - this.lastWheelEdgeAt > WHEEL_EDGE_RESET_MS || Math.sign(this.wheelEdgeDelta) !== Math.sign(e.deltaY)) {
        this.wheelEdgeDelta = 0;
      }
      this.lastWheelEdgeAt = now;
      this.wheelEdgeDelta += e.deltaY;
      if (Math.abs(this.wheelEdgeDelta) < WHEEL_EDGE_THRESHOLD) return;
      this.wheelEdgeDelta = 0;
      this.lastWheelSwitchAt = now;
      if (goingNext) this.switchByWheel(this.sources[idx + 1], 'top');
      else this.switchByWheel(this.sources[idx - 1], 'bottom');
    },
    switchByWheel(key, edge) {
      this.transitionName = edge === 'bottom' ? 'site-prev' : 'site-next';
      this.saveScroll(this.tab);
      this.tab = key;
      this.$nextTick(() => {
        const body = this.$refs.body;
        if (!body) return;
        body.scrollTop = edge === 'bottom' ? body.scrollHeight : 0;
      });
    },
    onSources(list) {
      this.sources = list.length ? list : [DEFAULT_TAB];
      if (!this.sources.includes(this.tab)) this.tab = this.sources[0];
    },
    select(key) {
      if (key === this.tab) return;
      const prevIdx = this.sources.indexOf(this.tab);
      const nextIdx = this.sources.indexOf(key);
      this.transitionName = nextIdx < prevIdx ? 'site-prev' : 'site-next';
      this.saveScroll(this.tab);
      this.tab = key;
      this.$nextTick(() => this.restoreScroll(key));
    },
    saveScroll(key) {
      if (this.$refs.body == null) return;
      setDashboardScroll(key, this.$refs.body.scrollTop);
    },
    restoreScroll(key) {
      const body = this.$refs.body;
      if (body == null) return;
      const target = this.ui.dashboardScroll[key] ?? 0;
      body.scrollTop = target;
      if (target === 0) return;
      const observer = new MutationObserver(() => {
        body.scrollTop = target;
        if (body.scrollTop >= target) observer.disconnect();
      });
      observer.observe(body, { childList: true, subtree: true });
      setTimeout(() => observer.disconnect(), 2000);
    },
  },
};
</script>

<style scoped>
.dp {
  position: relative;
  padding: var(--dash-gap);
}
.dp__body {
  max-height: var(--dash-body-max);
  overflow-y: auto;
  padding-left: 56px;
}
</style>
