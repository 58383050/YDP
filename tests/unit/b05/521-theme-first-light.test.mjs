// 521（G-CAND-542）：首次未手动选择主题时默认亮色；已有明确选择时按 128 恢复，
// 不被首次默认覆盖。通过真实后端 /api/ui-prefs/waterfall_theme 契约验证持久化与默认值行为。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { bindThemeTarget, loadTheme, applyTheme, saveTheme } from '../../../src/web/shell/theme-state.js';
import { ACTIONS } from '../../../src/web/shell/topbar-model.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const getServer = createSharedServer(before, after, { prefix: 'r275-521-' });

test('521 首次无偏好＝亮色；保存深色后重启/回读恢复深色；非法值被 400 拒绝', async (t) => {
  const srv = getServer();
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' && input.startsWith('/') ? `${srv.baseUrl}${input}` : input;
    return realFetch(url, init);
  };
  t.after(() => { globalThis.fetch = realFetch; });

  // 1. 首次无偏好时服务端返回 null，前端默认亮色。
  const initialPref = await srv.request('GET', '/api/ui-prefs/waterfall_theme');
  assert.equal(initialPref.status, 200);
  assert.equal(initialPref.body.value, null);
  assert.equal(await loadTheme(), 'light');

  // 2. 保存深色后，回读并经唯一渲染出口生效。
  assert.equal(await saveTheme('dark'), true);
  const persisted = await srv.request('GET', '/api/ui-prefs/waterfall_theme');
  assert.equal(persisted.status, 200);
  assert.equal(persisted.body.value, 'dark');

  const framework = { theme: { dark: false } };
  bindThemeTarget(framework);
  const loaded = await loadTheme();
  assert.equal(loaded, 'dark');
  applyTheme(loaded);
  assert.equal(framework.theme.dark, true, '恢复后的深色经唯一渲染出口生效');

  // 3. 非法主题值被后端拒绝，不覆盖已保存的深色。
  const bad = await srv.request('PUT', '/api/ui-prefs/waterfall_theme', { value: 'neon-invalid' });
  assert.equal(bad.status, 400);
  const afterBad = await srv.request('GET', '/api/ui-prefs/waterfall_theme');
  assert.equal(afterBad.body.value, 'dark');

  // 4. 切回亮色后可正常覆盖。
  assert.equal(await saveTheme('light'), true);
  assert.equal(await loadTheme(), 'light');
  applyTheme('light');
  assert.equal(framework.theme.dark, false);
});

test('521 顶栏只有一个主题切换入口，深色背景 token 保持 #212121', () => {
  assert.equal(ACTIONS.filter(({ id }) => id === 'theme').length, 1);
  assert.equal(tokens.colors.dark.background, '#212121');
});
