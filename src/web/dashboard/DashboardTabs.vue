<template>
  <nav
    ref="dock"
    class="dash-dock"
    data-testid="dashboard-tabs"
    role="tablist"
    aria-orientation="vertical"
    aria-label="站点端口导航"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
    @focusout="onFocusOut"
  >
    <div ref="list" class="dash-dock__list" :class="{ 'dash-dock__list--tracking': pointerY !== null }">
      <button
        v-for="(tab, index) in tabs"
        :key="tab.key"
        :ref="`tab-${index}`"
        type="button"
        class="dash-dock__tab"
        :class="{ 'dash-dock__tab--active': tab.key === active }"
        :style="tabStyle(index, tab.key)"
        :data-testid="`dashboard-tab-${tab.key}`"
        role="tab"
        :aria-selected="tab.key === active"
        @focus="focusKey = tab.key"
        @pointerenter="select(tab.key)"
        @click="select(tab.key)"
      >
        {{ tab.label }}
      </button>
    </div>
  </nav>
</template>

<script>
// 经典 macOS Dock 高斯衰减公式：围绕鼠标 Y 坐标按距离平滑放大、探出、变实
const FALLOFF_SIGMA_PX = 68;
const IDLE_SHIFT_PCT = -48;
const ACTIVE_IDLE_SHIFT_PCT = -28;
const HOVER_SHIFT_PCT = 4;
const IDLE_SCALE = 0.84;
const ACTIVE_IDLE_SCALE = 0.92;
const HOVER_SCALE = 1.08;
const IDLE_OPACITY = 0.42;
const ACTIVE_IDLE_OPACITY = 0.72;

export default {
  name: 'DashboardTabs',
  props: {
    tabs: { type: Array, default: () => [] },
    active: { type: String, required: true },
  },
  data() {
    return {
      pointerY: null,
      focusKey: null,
      centers: [],
      rafId: null,
    };
  },
  beforeDestroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
  },
  methods: {
    select(key) {
      this.$emit('select', key);
    },
    measureCenters() {
      const list = this.$refs.list;
      if (!list) return;
      const listTop = list.getBoundingClientRect().top;
      this.centers = this.tabs.map((_, index) => {
        const ref = this.$refs[`tab-${index}`];
        const el = Array.isArray(ref) ? ref[0] : ref;
        if (!el) return null;
        return listTop + el.offsetTop + el.offsetHeight / 2 - list.scrollTop;
      });
    },
    onPointerMove(event) {
      const clientY = event.clientY;
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        if (this.pointerY === null || this.centers.length !== this.tabs.length) {
          this.measureCenters();
        }
        this.pointerY = clientY;
      });
    },
    onPointerLeave() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.pointerY = null;
    },
    onFocusOut(event) {
      if (!this.$refs.dock?.contains(event.relatedTarget)) {
        this.focusKey = null;
      }
    },
    influenceAt(index, key) {
      if (this.focusKey === key && this.pointerY === null) return 1;
      if (this.pointerY === null) return null;
      const center = this.centers[index];
      if (center == null) return 0;
      const dist = this.pointerY - center;
      return Math.exp(-(dist * dist) / (2 * FALLOFF_SIGMA_PX * FALLOFF_SIGMA_PX));
    },
    tabStyle(index, key) {
      const isActive = key === this.active;
      const t = this.influenceAt(index, key);
      if (t === null) {
        const shift = isActive ? ACTIVE_IDLE_SHIFT_PCT : IDLE_SHIFT_PCT;
        const scale = isActive ? ACTIVE_IDLE_SCALE : IDLE_SCALE;
        const opacity = isActive ? ACTIVE_IDLE_OPACITY : IDLE_OPACITY;
        return {
          transform: `translateX(${shift}%) scale(${scale})`,
          opacity: String(opacity),
          zIndex: isActive ? 2 : 1,
        };
      }
      const baseShift = isActive ? ACTIVE_IDLE_SHIFT_PCT : IDLE_SHIFT_PCT;
      const baseScale = isActive ? ACTIVE_IDLE_SCALE : IDLE_SCALE;
      const baseOpacity = isActive ? ACTIVE_IDLE_OPACITY : IDLE_OPACITY;
      const shift = baseShift + (HOVER_SHIFT_PCT - baseShift) * t;
      const scale = baseScale + (HOVER_SCALE - baseScale) * t;
      const opacity = baseOpacity + (1 - baseOpacity) * t;
      return {
        transform: `translateX(${shift.toFixed(2)}%) scale(${scale.toFixed(3)})`,
        opacity: opacity.toFixed(3),
        zIndex: Math.round(t * 20) + (isActive ? 5 : 1),
        boxShadow: t > 0.35 ? `0 4px 12px rgba(0, 0, 0, ${(0.18 * t).toFixed(2)})` : 'none',
      };
    },
  },
};
</script>

<style scoped>
.dash-dock {
  position: fixed;
  left: 0;
  top: calc(var(--dash-appbar, 56px) + (100vh - var(--dash-appbar, 56px)) / 2);
  transform: translateY(-50%);
  z-index: 20;
  max-height: var(--dash-body-max);
  padding: 12px 18px 12px 0;
  display: flex;
  align-items: center;
  pointer-events: none;
}
.dash-dock__list {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  max-height: calc(var(--dash-body-max) - 24px);
  overflow-y: auto;
  overflow-x: visible;
  scrollbar-width: none;
  pointer-events: auto;
}
.dash-dock__list::-webkit-scrollbar {
  display: none;
}
.dash-dock__tab {
  position: relative;
  width: 108px;
  min-height: 24px;
  padding: 2px 10px;
  border: 1px solid var(--dash-border);
  border-left: none;
  border-radius: 0 var(--dash-radius) var(--dash-radius) 0;
  background: var(--dash-surface);
  color: inherit;
  font-size: 12px;
  line-height: 1.4;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transform-origin: left center;
  cursor: pointer;
  user-select: none;
  will-change: transform, opacity;
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 140ms ease,
    box-shadow 180ms ease;
}
.dash-dock__list--tracking .dash-dock__tab {
  transition: transform 70ms ease-out,
    opacity 70ms ease-out,
    border-color 120ms ease,
    box-shadow 100ms ease-out;
}
.dash-dock__tab--active {
  border-color: var(--dash-primary);
  color: var(--dash-primary);
  font-weight: 600;
}
.dash-dock__tab:focus-visible {
  outline: 2px solid var(--dash-primary);
  outline-offset: -2px;
}
@media (prefers-reduced-motion: reduce) {
  .dash-dock__tab,
  .dash-dock__list--tracking .dash-dock__tab {
    transition: none;
  }
}
</style>
