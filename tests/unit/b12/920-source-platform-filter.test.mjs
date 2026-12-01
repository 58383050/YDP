import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHandler } from '../../../src/server/http.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

test('920 已展示图片来源平台筛选：真实路由只筛选，不新增来源选择入口', () => {
  const routes = createWaterfallRoutes({ domain: { view: {} }, reveal: null });
  assert.deepEqual(routes.filter((route) => /source[-_]?select|platform[-_]?select/i.test(route.path)), []);
  const control = fs.readFileSync(`${ROOT}/src/web/waterfall/ViewFilterControl.vue`, 'utf8');
  assert.match(control, /filter-strict|filter-lenient/);
  assert.equal(/add-source|source-picker|platform-picker/i.test(control), false);
  const store = fs.readFileSync(`${ROOT}/src/web/shell/store.js`, 'utf8');
  assert.match(store, /setWaterfallStrict|toggleResultsSource/);
  assert.equal(typeof createHandler, 'function');
});
