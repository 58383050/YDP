<template>
  <div class="topbar-actions" data-testid="topbar-actions">
    <div ref="strip" class="topbar-actions__strip" @scroll.passive="onScroll">
      <button
        v-for="action in actions"
        :key="action.id"
        type="button"
        class="topbar-actions__btn"
        :data-testid="action.testid"
        :aria-pressed="pressed(action.id)"
        :aria-label="labelOf(action)"
        :title="labelOf(action)"
        @click="$emit('action', action.id)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons[action.id]" /></svg>
      </button>
    </div>
    <span
      v-if="geo.overflow && at.left"
      class="topbar-actions__fade topbar-actions__fade--left"
      data-testid="topbar-fade-left"
      aria-hidden="true"
    ></span>
    <span
      v-if="geo.overflow && at.right"
      class="topbar-actions__fade topbar-actions__fade--right"
      data-testid="topbar-fade-right"
      aria-hidden="true"
    ></span>
  </div>
</template>

<script>
import { ACTIONS, overflowOf, edges, snapTarget, shouldResetScroll } from './topbar-model.js';
import { downloadIcon, tableSplitIcon, themeIcon, fullscreenIcon, fullscreenExitIcon, settingsIcon, exitIcon } from '../material-icons.js';
import tokens from './tokens.json';

const T = tokens.topbar;

export default {
  name: 'TopBarActions',
  props: {
    visible: { type: Boolean, default: true },
    dark: { type: Boolean, default: false },
    fullscreen: { type: Boolean, default: false },
  },
  data() {
    return { actions: ACTIONS, widths: [], avail: 0, scrollLeft: 0, snapTimer: null };
  },
  computed: {
    icons() {
      return {
        'misc-search':
          'M10 4H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-2v5H4V6h6Z' +
          'M5 17l3.5-4.5 2.5 3 2.5-3 3.5 4.5Z' +
          'M16 2a4.5 4.5 0 1 0 2.4 8.3l3.2 3.2 1.4-1.4-3.2-3.2A4.5 4.5 0 0 0 16 2Z' +
          'M16 4a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5Z',
        artists: 'M3 6H21V8H3ZM3 11H21V13H3ZM3 16H21V18H3Z',
        downloads: downloadIcon,
        s04: tableSplitIcon,
        theme: themeIcon,
        fullscreen: this.fullscreen ? fullscreenExitIcon : fullscreenIcon,
        settings: settingsIcon,
        exit: exitIcon,
      };
    },
    geo() {
      return overflowOf(this.widths, this.avail);
    },
    at() {
      return edges(this.scrollLeft, this.geo.maxScroll);
    },
  },
  watch: {
    // 顶栏收起后重新显示 → 回到快捷图标起点（seq 462）；同界面普通渲染不重置。
    visible(next, prev) {
      if (!shouldResetScroll({ kind: 'reveal', prevVisible: prev, visible: next })) return;
      this.resetScrollToStart();
    },
  },
  mounted() {
    this.$nextTick(this.measure);
    // 可用宽度受字体/滚动条出现影响的二次布局影响（实测首帧 189px → 定稿 192px）：
    // 尺寸变化与字体就绪都重测，避免 maxScroll 偏大导致「滚到右端仍显示右渐隐」。
    if (typeof ResizeObserver === 'function') {
      this.ro = new ResizeObserver(this.measure);
      this.ro.observe(this.$refs.strip);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(this.measure);
    window.addEventListener('resize', this.measure);
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.measure);
    if (this.ro) this.ro.disconnect();
    clearTimeout(this.snapTimer);
  },
  methods: {
    labelOf(action) {
      if (action.id === 'fullscreen') return this.fullscreen ? '退出全屏' : '全屏';
      if (action.id === 'theme') return this.dark ? '亮色' : '暗色';
      return action.label;
    },
    pressed(id) {
      if (id === 'theme') return this.dark ? 'true' : 'false';
      if (id === 'fullscreen') return this.fullscreen ? 'true' : 'false';
      return undefined; // 其余项是动作按钮，不是切换态
    },
    measure() {
      const strip = this.$refs.strip;
      if (!strip) return;
      const buttons = [...strip.children];
      const gap = T.gapPx;
      this.widths = buttons.map((el, i) => el.offsetWidth + (i === buttons.length - 1 ? 0 : gap));
      this.avail = strip.clientWidth;
      this.scrollLeft = strip.scrollLeft;
    },
    onScroll() {
      const strip = this.$refs.strip;
      if (!strip) return;
      this.scrollLeft = strip.scrollLeft;
      clearTimeout(this.snapTimer);
      this.snapTimer = setTimeout(this.snap, 150); // 用户结束滑动后才允许调整停靠
    },
    snap() {
      const strip = this.$refs.strip;
      if (!strip || !this.geo.overflow) return;
      const target = snapTarget(strip.scrollLeft, this.widths, this.geo.maxScroll);
      const distance = Math.abs(target - strip.scrollLeft);
      if (distance < 1) return;
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
      // 小幅校正做平滑位移；大幅落点直接对齐（避免长距离滚动动画）；减动态一律瞬时。
      const behavior = reduce || distance > T.snapMaxPx ? 'auto' : 'smooth';
      strip.scrollTo({ left: target, behavior });
    },
    resetScrollToStart() {
      const strip = this.$refs.strip;
      if (!strip) return;
      strip.scrollLeft = 0;
      this.scrollLeft = 0;
    },
  },
};
</script>

<style scoped>
.topbar-actions {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
  flex: 0 1 auto;
}
.topbar-actions__strip {
  display: flex;
  align-items: center;
  gap: var(--tb-gap);
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  white-space: nowrap;
}
.topbar-actions__strip::-webkit-scrollbar {
  width: 0;
  height: 0;
}
.topbar-actions__btn {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  font: inherit;
  font-size: var(--tb-control-size);
  color: var(--tb-icon);
  border-radius: var(--tb-pill);
  background: transparent;
  cursor: pointer;
}
.topbar-actions__btn svg {
  width: 24px;
  fill: currentColor;
}
.topbar-actions__btn:hover {
  background: var(--tb-hover-bg);
}
.topbar-actions__btn:active {
  background: var(--tb-active-bg);
}
/* 渐隐只提示本区内部溢出：不占按钮槽、不挡点击、不吞指针事件（seq 459）。 */
.topbar-actions__fade {
  position: absolute;
  top: 0;
  bottom: 0;
  width: var(--tb-fade-width);
  pointer-events: none;
}
.topbar-actions__fade--left {
  left: 0;
  background: linear-gradient(to right, var(--tb-bg), transparent);
}
.topbar-actions__fade--right {
  right: 0;
  background: linear-gradient(to left, var(--tb-bg), transparent);
}
</style>
