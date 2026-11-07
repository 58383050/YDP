import Vue from 'vue';
import Vuetify from 'vuetify/lib/framework';
import tokens from './tokens.json';

Vue.use(Vuetify);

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
      themes: {
        light: themeOptions(tokens.colors.light),
        dark: { dark: true, ...themeOptions(tokens.colors.dark) },
      },
    },
  });
}
