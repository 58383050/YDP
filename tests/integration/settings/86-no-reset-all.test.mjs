import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createUiPrefRoutes as createTaskRoutes } from '../../../src/server/crawl/ui-pref-routes.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

test('86 既有设置逐项更改保留：改一项不改动其他项', (t) => {
  const { prefs } = createWaterfallEnv(t);
  const routes = createTaskRoutes({ view: {}, prefs }).filter(({ path }) => path === '/api/ui-prefs/:key');
  const get = (key) => routes.find(({ method }) => method === 'GET').handler({ params: { key } }).value;
  const put = (key, value) => routes.find(({ method }) => method === 'PUT')
    .handler({ params: { key }, body: { value } });
  put('waterfall_show_reso', true);
  put('waterfall_preload_num', 4);
  put('waterfall_show_reso', false);
  assert.equal(get('waterfall_show_reso'), false);
  assert.equal(get('waterfall_preload_num'), 4);
});

test('86 偏好与设置端点没有整体重置或恢复默认动作', (t) => {
  const { prefs, priority } = createWaterfallEnv(t);
  const routes = [...createTaskRoutes({ view: {}, prefs }), ...createSettingsRoutes({ priority })];
  for (const { method, path } of routes) {
    assert.doesNotMatch(path, /reset|restore-default|defaults/i, path);
    if (path.startsWith('/api/ui-prefs') || path.startsWith('/api/settings')) {
      assert.notEqual(method, 'DELETE', path);
    }
  }
});

test('86 设置抽屉与扩展设置界面没有一键恢复全部默认入口', () => {
  const extension = 'src/web/shell/settings-extension';
  const files = [
    'src/web/shell/SettingsDrawer.vue',
    ...readdirSync(extension).filter((name) => name.endsWith('.vue')).map((name) => `${extension}/${name}`),
  ];
  for (const file of files) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /(一键|全部|所有)[^<\n]{0,8}(默认|重置)|恢复默认(设置|偏好)|重置(设置|偏好)/,
      file,
    );
  }
});
