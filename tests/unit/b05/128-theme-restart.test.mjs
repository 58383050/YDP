// 128（G-CAND-135）：应用重启恢复最近一次明确生效的亮/暗主题；
// 只写既有 waterfall_theme 偏好键，不新增主题种类或语言入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bindThemeTarget, loadTheme, saveTheme, applyTheme,
} from '../../../src/web/shell/theme-state.js';

const realFetch = globalThis.fetch;

function stubFetch(t, handler) {
  globalThis.fetch = handler;
  t.after(() => { globalThis.fetch = realFetch; });
}

test('128 重启读取已保存深色：恢复深色，不被首次默认亮色覆盖', async (t) => {
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: 'dark' }) }));
  assert.equal(await loadTheme(), 'dark');
  const framework = { theme: { dark: false } };
  bindThemeTarget(framework);
  applyTheme(await loadTheme());
  assert.equal(framework.theme.dark, true, '渲染出口同步为深色');
});

test('128 已保存亮色同样恢复；缺失/非法/读取失败才回退亮色', async (t) => {
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: 'light' }) }));
  assert.equal(await loadTheme(), 'light');
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: null }) }));
  assert.equal(await loadTheme(), 'light');
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: 'purple' }) }));
  assert.equal(await loadTheme(), 'light');
  stubFetch(t, async () => { throw new Error('offline'); });
  assert.equal(await loadTheme(), 'light');
});

test('128 明确切换只写既有 waterfall_theme 键；保存失败如实返回 false', async (t) => {
  const calls = [];
  stubFetch(t, async (url, options) => {
    calls.push({ url, method: options?.method, body: JSON.parse(options.body) });
    return { ok: url === '/api/ui-prefs/waterfall_theme' };
  });
  assert.equal(await saveTheme('dark'), true);
  assert.deepEqual(calls, [{
    url: '/api/ui-prefs/waterfall_theme',
    method: 'PUT',
    body: { value: 'dark' },
  }]);
  assert.equal(await saveTheme('unknown'), false);
  assert.equal(calls.length, 1, '非法模式不写');
});
