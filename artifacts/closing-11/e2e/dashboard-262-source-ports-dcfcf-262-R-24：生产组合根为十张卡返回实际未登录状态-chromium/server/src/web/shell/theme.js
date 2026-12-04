import Vue from 'vue';
import Vuetify from 'vuetify/lib/framework';
// vuetify/lib/framework 只含框架服务、不自动注册组件（install.js：components 需显式传入），
// 不传则 v-app/v-main/v-app-bar/v-btn 渲染为未解析元素、theme--light/dark 类永不出现（B08 根因）。
// 登记集＝当前模板实际使用的构件；后续面板新增构件时在此补（不整包注册）。
// App.vue/TopBar.vue：VApp/VAppBar/VBtn/VMain；
// 瀑布流既有右键菜单与黑名单 chip（冻结原件 L66/v-menu、:8810 v-chip）：
// VMenu/VList/VListItem/VListItemTitle/VChip——只登记实际用到的，组件未注册会退化成裸自定义元素。
// B05 M4：预览宿主用 VDialog（原件 :9572 v-dialog fullscreen 同构）——不登记则渲染为裸元素、
// 滚动锁与层级失效；依赖（VOverlay 等）由组件模块内部带入。
import { VApp, VAppBar, VBtn, VMain, VMenu, VList, VListItem, VListItemTitle, VChip, VDialog } from 'vuetify/lib/components';
import tokens from './tokens.json';
import { bindThemeTarget } from './theme-state.js';

Vue.use(Vuetify, {
  components: { VApp, VAppBar, VBtn, VMain, VMenu, VList, VListItem, VListItemTitle, VChip, VDialog },
});

function themeOptions(palette) {
  return {
    primary: palette.primary,
    secondary: palette.primary,
    accent: palette.primary,
    background: palette.background,
    surface: palette.surface,
    appBar: palette.appBar,
  };
}

// mode 由 theme-state.loadTheme() 在创建根实例前提供（seq 128/521：恢复上次手动选择、
// 首次无记录回退亮色）；本文件不再硬编码 dark:false 常量。dark 开关在 theme 层，
// themes.light/dark 只放色板键——dark 布尔混进色板会让 parsedTheme 抛错（原件 1354—1371）。
export function createVuetify(mode = 'light') {
  const instance = new Vuetify({
    theme: {
      dark: mode === 'dark',
      themes: {
        light: themeOptions(tokens.colors.light),
        dark: themeOptions(tokens.colors.dark),
      },
    },
  });
  // 运行时切换的唯一出口（theme-state.applyTheme 只写该 framework 的 theme.dark）。
  bindThemeTarget(instance.framework);
  return instance;
}
