// 521（G-CAND-542）：首次未手动选择主题时默认亮色；已有明确选择时按 128 恢复，
// 不被首次默认覆盖。启动回读在创建可交互根实例之前完成，顶栏只有一个主题切换入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { bindThemeTarget, loadTheme, applyTheme } from '../../../src/web/shell/theme-state.js';
import { ACTIONS } from '../../../src/web/shell/topbar-model.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dirname, '../../..');
const realFetch = globalThis.fetch;

function stubFetch(t, handler) {
  globalThis.fetch = handler;
  t.after(() => { globalThis.fetch = realFetch; });
}

test('521 首次无偏好＝亮色；已有深色记录启动恢复深色', async (t) => {
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: null }) }));
  assert.equal(await loadTheme(), 'light');
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: 'dark' }) }));
  assert.equal(await loadTheme(), 'dark');
  const framework = { theme: { dark: false } };
  bindThemeTarget(framework);
  applyTheme(await loadTheme());
  assert.equal(framework.theme.dark, true, '恢复后的深色经唯一渲染出口生效');
});

test('521 启动回读在创建根实例之前完成，且只经既有 waterfall_theme 键', () => {
  const main = fs.readFileSync(path.join(ROOT, 'src/web/main.js'), 'utf8');
  const readAt = main.indexOf('const theme = await loadTheme()');
  const mountAt = main.indexOf('vuetify: createVuetify(theme)');
  assert.notEqual(readAt, -1, '启动必须回读主题');
  assert.notEqual(mountAt, -1, '根实例必须消费回读结果');
  assert.ok(readAt < mountAt, '回读先于根实例创建，迟到响应不得覆盖已保存选择');

  const state = fs.readFileSync(path.join(ROOT, 'src/web/shell/theme-state.js'), 'utf8');
  assert.match(state, /\/api\/ui-prefs\/waterfall_theme/);
});

test('521 顶栏只有一个主题切换入口，切换同时经唯一渲染出口与既有存储键', () => {
  assert.equal(ACTIONS.filter(({ id }) => id === 'theme').length, 1);
  const topbar = fs.readFileSync(path.join(ROOT, 'src/web/shell/TopBar.vue'), 'utf8');
  assert.match(topbar, /action === 'theme'\) this\.toggleTheme\(\)/);
  assert.match(topbar, /applyTheme\(next\)/);
  assert.match(topbar, /saveTheme\(next\)/);
  assert.equal(tokens.colors.dark.background, '#212121');
});
