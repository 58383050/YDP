import Vue from 'vue';
import Vuetify from 'vuetify/lib/framework';
// vuetify/lib/framework 只含框架服务、不自动注册组件（install.js：components 需显式传入），
// 不传则 v-app/v-main/v-app-bar/v-btn 渲染为未解析元素、theme--light/dark 类永不出现（B08 根因）。
// 登记集＝当前模板实际使用的四个构件（App.vue/AppBar.vue）；后续面板新增构件时在此补。
import { VApp, VAppBar, VBtn, VMain } from 'vuetify/lib/components';
import tokens from './tokens.json';

Vue.use(Vuetify, { components: { VApp, VAppBar, VBtn, VMain } });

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

export function createVuetify() {
  return new Vuetify({
    theme: {
      // 原件 1354—1371 行 installVuetify：dark 开关在 theme 层（dark: false 起，运行时可切换），
      // themes.light/dark 只放色板键——dark 布尔混进色板会让 parsedTheme 抛错。
      dark: false,
      themes: {
        light: themeOptions(tokens.colors.light),
        dark: themeOptions(tokens.colors.dark),
      },
    },
  });
}
