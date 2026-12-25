<template>
  <!-- 单条顶栏（seq 106/108/110/991/995）：左侧菜单与页码、当前勾选画师、右侧快捷图标；下滚收起、上滑/回顶/
       聚焦/操作期间恢复。显隐载体＝scroll-visibility 指令（唯一滚动监听），显隐位存 store.shell。 -->
  <!-- 弹层必须是工具条的兄弟节点：v-app-bar 自带内联 transform（fixed 定位的包含块），
       放在栏内的 position:fixed 会被裁到 48px 高，弹层落到视口外。 -->
  <div class="topbar-root">
    <v-app-bar
      ref="barRef"
      app
      flat
      :height="barHeight"
      color="transparent"
      class="topbar app-bar-glass"
      :class="{ 'sv-hidden': autoHidden, 'app-bar--auto-hidden': autoHidden }"
      :style="cssVars"
      data-testid="topbar"
    >
      <div class="topbar__inner">
        <TopBarInfo />
        <div class="topbar__search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="searchIcon" /></svg>
          <input type="search" aria-label="当前勾选画师" :value="selectedArtistName" readonly />
        </div>
        <TopBarActions
          ref="actions"
          :visible="!hidden"
          :dark="dark"
          :fullscreen="fullscreen"
          @action="onAction"
        />
      </div>
      <span v-if="notice !== ''" class="topbar__notice" data-testid="topbar-notice" role="status">{{ notice }}</span>
    </v-app-bar>
    <SettingsDrawer v-if="settingsOpen" :extension-open="extensionTab !== null"
      @close="settingsOpen = false" @open-extension="openExtension" />
    <ExtensionOverlay ref="extension" :tab="extensionTab" @select="extensionTab = $event" @close="extensionTab = null" />
    <ExitConfirmDialog
      v-if="exitState.confirmOpen"
      :busy="exitState.phase === 'exiting'"
      :error="exitState.error"
      @confirm="onConfirmExit"
      @cancel="onCancelExit"
    />
  </div>
</template>

<script>
import TopBarInfo from './TopBarInfo.vue';
import TopBarActions from './TopBarActions.vue';
import SettingsDrawer from './SettingsDrawer.vue';
import ExtensionOverlay from './settings-extension/ExtensionOverlay.vue';
import ExitConfirmDialog from './ExitConfirmDialog.vue';
import {
  getShell, setTopbarHidden, togglePanel, toggleDownloadPanel,
} from './store.js';
import { applyTheme, saveTheme } from './theme-state.js';
import { requestExit, cancelExit, confirmExit, getExitState } from './exit-flow.js';
import { searchIcon } from '../material-icons.js';
import tokens from './tokens.json';

const T = tokens.topbar;
const C = tokens.colors;
// 拷贝自新版原件 Yande.re 瀑布流浏览-0.39.2.user.js（顶栏自动显隐参数）
const HIDE_AFTER = 80;
const NEAR_TOP = 24;
const DIRECTION_DELTA = 8;
const REVEAL_ZONE = 12;

export default {
  name: 'TopBar',
  components: { TopBarInfo, TopBarActions, SettingsDrawer, ExtensionOverlay, ExitConfirmDialog },
  props: {
    artists: { type: Array, required: true },
    page: { type: String, default: 'home' },
  },
  data() {
    return {
      searchIcon,
      settingsOpen: false,
      extensionTab: null,
      exitState: getExitState(),
      notice: '',
      fullscreen: false,
      pointerIn: false,
      autoHidden: false,
      lastScrollY: 0,
      scrollDelta: 0,
      scrollTicking: false,
    };
  },
  computed: {
    hidden() {
      return getShell().topbarHidden;
    },
    dark() {
      return this.$vuetify.theme.dark === true;
    },
    barHeight() {
      return tokens.layout.appBarHeightPx;
    },
    selectedArtistName() {
      const selected = this.artists.filter((artist) => artist.selected);
      return selected.length === 1 ? selected[0].name : '';
    },
    cssVars() {
      const palette = this.dark ? C.dark : C.light;
      return {
        '--tb-height': `${this.barHeight}px`,
        '--tb-gap': `${T.gapPx}px`,
        '--tb-radius': `${tokens.layout.radiusPx}px`,
        '--tb-control-size': `${tokens.layout.controlFontSizePx}px`,
        '--tb-bg': palette.appBar,
        '--tb-field': this.dark ? palette.border : C.light.field,
        '--tb-icon': this.dark ? palette.text : C.light.icon,
        '--tb-pill': `${tokens.layout.pillRadiusPx}px`,
        '--tb-border': palette.border,
        '--tb-fade-width': `${T.fadeWidthPx}px`,
        '--tb-hover-bg': this.dark ? T.hoverBackground.dark : T.hoverBackground.light,
        '--tb-active-bg': this.dark ? T.activeBackground.dark : T.activeBackground.light,
      };
    },
  },
  watch: {
    // 路由重新进入瀑布流界面：右区横滚回到首个入口（seq 462；同界面渲染不重置）。
    page(next, prev) {
      if (next === 'home' && prev !== 'home' && this.$refs.actions) {
        this.$refs.actions.resetScrollToStart();
      }
    },
  },
  mounted() {
    this.lastScrollY = window.scrollY;
    window.addEventListener('keydown', this.onKeydown);
    window.addEventListener('scroll', this.onWindowScroll, { passive: true });
    window.addEventListener('mousemove', this.onPointerMove, { passive: true });
    document.addEventListener('focusin', this.onFocusIn);
    this.$el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    document.addEventListener('fullscreenchange', this.syncFullscreen);
    document.addEventListener('fullscreenerror', this.onFullscreenError);
    this.syncFullscreen();
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKeydown);
    window.removeEventListener('scroll', this.onWindowScroll);
    window.removeEventListener('mousemove', this.onPointerMove);
    document.removeEventListener('focusin', this.onFocusIn);
    this.$el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    document.removeEventListener('fullscreenchange', this.syncFullscreen);
    document.removeEventListener('fullscreenerror', this.onFullscreenError);
    clearTimeout(this.noticeTimer);
  },
  methods: {
    setAutoHidden(hidden) {
      this.scrollDelta = 0;
      if (this.autoHidden !== hidden) {
        this.autoHidden = hidden;
        setTopbarHidden(hidden);
      }
    },
    isPointerOverBar() {
      const el = this.$refs.barRef?.$el;
      return Boolean(el && (el.matches(':hover') || this.pointerIn || this.$el.contains(document.activeElement)));
    },
    onWindowScroll() {
      if (this.scrollTicking) return;
      this.scrollTicking = true;
      window.requestAnimationFrame(() => {
        this.scrollTicking = false;
        const y = window.scrollY;
        const delta = y - this.lastScrollY;
        this.lastScrollY = y;
        if (y <= NEAR_TOP) {
          if (this.autoHidden) this.setAutoHidden(false);
          else this.scrollDelta = 0;
          return;
        }
        if (delta !== 0 && (this.scrollDelta > 0) !== (delta > 0)) this.scrollDelta = 0;
        this.scrollDelta += delta;
        if (this.scrollDelta > DIRECTION_DELTA && y > HIDE_AFTER) {
          if (this.isPointerOverBar()) {
            this.scrollDelta = 0;
            return;
          }
          this.setAutoHidden(true);
        } else if (this.scrollDelta < -DIRECTION_DELTA) {
          this.setAutoHidden(false);
        }
      });
    },
    onPointerMove(ev) {
      if (!this.autoHidden || ev.clientY > REVEAL_ZONE) return;
      this.setAutoHidden(false);
    },
    onFocusIn(ev) {
      if (!this.autoHidden) return;
      if (ev.target?.closest?.('.v-app-bar')) this.setAutoHidden(false);
    },
    openExtension(tab) {
      if (this.extensionTab === null) this.extensionTab = tab;
      else this.$refs.extension.selectTab(tab);
    },
    navigateFromExtension(navigate) {
      if (this.extensionTab === null) {
        navigate();
        return true;
      }
      return this.$refs.extension.requestLeave(() => {
        this.extensionTab = null;
        navigate();
      });
    },
    onPointerDown() {
      this.pointerIn = true;
    },
    onPointerUp() {
      this.pointerIn = false;
    },
    onAction(action) {
      if (action === 'misc-search') location.hash = '#/misc-search';
      else if (action === 'artists') togglePanel();
      else if (action === 'downloads') toggleDownloadPanel();
      else if (action === 's04') this.toggleDashboard();
      else if (action === 'theme') this.toggleTheme();
      else if (action === 'fullscreen') this.toggleFullscreen();
      else if (action === 'settings') this.settingsOpen = true;
      else if (action === 'exit') requestExit();
    },
    toggleDashboard() {
      location.hash = this.page === 'dashboard' ? '' : '#/dashboard';
    },
    onKeydown(event) {
      if (event.key !== 'Escape' || event.defaultPrevented || this.page !== 'dashboard') return;
      if (document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      this.toggleDashboard();
    },
    toggleTheme() {
      const next = this.dark ? 'light' : 'dark';
      applyTheme(next); // 唯一渲染出口
      saveTheme(next); // 持久化沿用既有 ui-prefs 键
    },
    async toggleFullscreen() {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        this.onFullscreenError();
      }
      this.syncFullscreen();
    },
    syncFullscreen() {
      this.fullscreen = document.fullscreenElement != null;
    },
    onFullscreenError() {
      this.fullscreen = document.fullscreenElement != null;
      this.showNotice('全屏请求被拒绝或当前环境不支持');
    },
    showNotice(text) {
      this.notice = text;
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => {
        this.notice = '';
      }, tokens.notice.durationMs);
    },
    onConfirmExit() {
      return confirmExit();
    },
    onCancelExit() {
      return cancelExit();
    },
  },
};
</script>

<style scoped>
/* 拷贝自新版原件 Yande.re 瀑布流浏览-0.39.2.user.js（.app-bar-glass） */
.topbar.app-bar-glass.v-sheet.v-app-bar {
  background: rgba(246, 248, 252, 0.82) !important;
  backdrop-filter: blur(12px) saturate(180%);
  -webkit-backdrop-filter: blur(12px) saturate(180%);
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  transition: transform 0.3s ease;
  will-change: transform;
}
.theme--dark .topbar.app-bar-glass.v-sheet.v-app-bar {
  background: rgba(30, 30, 30, 0.82) !important;
  border-bottom-color: rgba(255, 255, 255, 0.09);
}
.topbar.app-bar-glass.app-bar--auto-hidden,
.topbar.sv-hidden {
  transform: translateY(-100%) !important;
  pointer-events: none;
}
/* 正在聚焦/输入时不收起（键盘可达）。 */
.topbar.sv-hidden:focus-within {
  transform: none !important;
  pointer-events: auto;
}
.topbar__inner {
  display: flex;
  align-items: center;
  gap: var(--tb-gap);
  width: 100%;
  min-width: 0;
  height: var(--tb-height);
}
.topbar__search {
  position: relative;
  flex: 1 3 20em;
  min-width: 0;
  max-width: 30em;
  margin-right: auto;
  color: var(--tb-icon);
}
.topbar__search input {
  width: 100%;
  min-height: 48px;
  padding: 5px 12px 5px 36px;
  border-radius: var(--tb-pill);
  background: var(--tb-field);
  color: inherit;
  text-overflow: ellipsis;
}
.topbar__search svg {
  position: absolute;
  inset: 0 auto 0 10px;
  margin: auto 0;
  width: 20px;
  fill: currentColor;
  pointer-events: none;
}
@media (max-width: 500px) {
  .topbar__search input { min-height: 32px; padding-left: 24px; }
  .topbar__search svg { left: 4px; width: 16px; }
}
.topbar__notice {
  position: absolute;
  top: 100%;
  left: 8px;
  padding: 2px 8px;
  font-size: var(--tb-control-size);
  color: inherit;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-bg);
}
@media (prefers-reduced-motion: reduce) {
  .topbar {
    transition: none;
  }
}
</style>
