// B05 M3 主题状态单测（seq 107/128/521/1012）：首次默认亮色、已有选择不被覆盖、
// applyTheme 是唯一渲染出口、保存只写既有 ui-prefs 键。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bindThemeTarget,
  loadTheme,
  saveTheme,
  applyTheme,
} from '../../../src/web/shell/theme-state.js';

const realFetch = globalThis.fetch;

function stubFetch(t, handler) {
  globalThis.fetch = handler;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
}

test('521 首次无偏好＝亮色；读取失败/非法值也不伪造深色', async (t) => {
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: null }) }));
  assert.equal(await loadTheme(), 'light');
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: 'purple' }) }));
  assert.equal(await loadTheme(), 'light');
  stubFetch(t, async () => {
    throw new Error('offline');
  });
  assert.equal(await loadTheme(), 'light');
});

test('128 已有深色记录启动恢复深色，不被默认亮色覆盖', async (t) => {
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: 'dark' }) }));
  assert.equal(await loadTheme(), 'dark');
});

test('107 applyTheme 只写 Vuetify 的模式布尔（唯一渲染出口）', () => {
  const framework = { theme: { dark: false } };
  bindThemeTarget(framework);
  applyTheme('dark');
  assert.equal(framework.theme.dark, true);
  applyTheme('light');
  assert.equal(framework.theme.dark, false);
  applyTheme('invalid'); // 非法值不改当前模式
  assert.equal(framework.theme.dark, false);
});

test('128 saveTheme 只写既有 ui-prefs 键（PUT waterfall_theme），失败如实返回 false', async (t) => {
  const calls = [];
  stubFetch(t, async (url, options) => {
    calls.push({ url, method: options?.method, body: JSON.parse(options.body) });
    return { ok: url === '/api/ui-prefs/waterfall_theme' };
  });
  assert.equal(await saveTheme('dark'), true);
  assert.deepEqual(calls[0], {
    url: '/api/ui-prefs/waterfall_theme',
    method: 'PUT',
    body: { value: 'dark' },
  });
  assert.equal(await saveTheme('unknown'), false, '非法模式不写');
  assert.equal(calls.length, 1);
});
