<template>
  <!-- 单条顶栏（seq 106/108/110/991/995）：左侧菜单与页码、当前勾选画师、右侧快捷图标；下滚收起、上滑/回顶/
       聚焦/操作期间恢复。显隐载体＝scroll-visibility 指令（唯一滚动监听），显隐位存 store.shell。 -->
  <!-- 弹层必须是工具条的兄弟节点：v-app-bar 自带内联 transform（fixed 定位的包含块），
       放在栏内的 position:fixed 会被裁到 48px 高，弹层落到视口外。 -->
  <div class="topbar-root">
    <v-app-bar
      v-scroll-visibility="scrollBinding"
      app
      flat
      :height="barHeight"
      color="appBar"
      class="topbar"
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
import { scrollVisibility } from './scroll-visibility.js';
import {
  getShell, setTopbarHidden, togglePanel, toggleDownloadPanel,
} from './store.js';
import { applyTheme, saveTheme } from './theme-state.js';
import { requestExit, cancelExit, confirmExit, getExitState } from './exit-flow.js';
import { searchIcon } from '../material-icons.js';
import tokens from './tokens.json';

const T = tokens.topbar;
const C = tokens.colors;

// 页面滚动适配器：视口滚动事件派发在 window/document 上，元素形态适配为指令认得的容器
// （scrollTop/scrollSource/addEventListener）——不构成第二套滚动监听，方向判定仍只在指令内。
const PAGE_SCROLL = {
  get scrollTop() {
    return window.scrollY;
  },
  scrollSource: window,
  addEventListener(type, cb) {
    window.addEventListener(type, cb, { passive: true });
  },
  removeEventListener(type, cb) {
    window.removeEventListener(type, cb);
  },
};

export default {
  name: 'TopBar',
  components: { TopBarInfo, TopBarActions, SettingsDrawer, ExtensionOverlay, ExitConfirmDialog },
  directives: { scrollVisibility },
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
    };
  },
  computed: {
    hidden() {
      return getShell().topbarHidden;
    },
    dark() {
      return this.$vuetify.theme.dark === true;
    },
    // 指令值：容器＋「聚焦/按压期间不收起」守卫＋显隐反转通知（写入 store 唯一显隐位）。
    scrollBinding() {
      return {
        getContainer: () => PAGE_SCROLL,
        shouldHold: () => this.pointerIn || this.$el.contains(document.activeElement),
        onToggle: (hidden) => setTopbarHidden(hidden),
      };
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
    window.addEventListener('keydown', this.onKeydown);
    this.$el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    document.addEventListener('fullscreenchange', this.syncFullscreen);
    document.addEventListener('fullscreenerror', this.onFullscreenError);
    this.syncFullscreen();
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKeydown);
    this.$el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    document.removeEventListener('fullscreenchange', this.syncFullscreen);
    document.removeEventListener('fullscreenerror', this.onFullscreenError);
    clearTimeout(this.noticeTimer);
  },
  methods: {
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
.topbar {
  /* 显隐只位移、不改文档流：作品位置与页面锚点不动（seq 106）。
     v-app-bar 以行内 style 固定 transform/margin，故本类必须带 !important 才生效。 */
  transition: transform 150ms ease-out;
}
.topbar.sv-hidden {
  transform: translateY(-100%) !important;
}
/* 正在聚焦/输入时不收起（键盘可达）。 */
.topbar.sv-hidden:focus-within {
  transform: none !important;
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
