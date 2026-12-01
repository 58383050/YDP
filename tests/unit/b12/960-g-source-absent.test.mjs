// B12 M5 960（FS012 / B12-DEBT-06）：现行不以 G 作为来源。
// 证据取自真实出面：来源序表、可选来源清单、适配器注册表、设置路由与平台客户端工厂；
// 不按「文件是否存在」断言，也不依赖方案散文。
import test from 'node:test';
import assert from 'node:assert/strict';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';

function env(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  return {
    db,
    priority: createPriorityResolver(db),
    registry: createAdapterRegistry(db),
    clientFor: createPlatformClientFactory(db),
  };
}

test('960 G 不在任何真实来源序表中（三序都不含 G）', (t) => {
  const { priority } = env(t);
  assert.deepEqual(priority.orderFor('image'), ['P', 'Y', 'D']);
  assert.deepEqual(priority.orderFor('name'), ['Y', 'D', 'P']);
  assert.deepEqual(priority.orderFor('tag'), ['Y', 'D', 'P']);
});

test('960 G 不在可选来源清单与适配器注册表中', (t) => {
  const { priority, registry } = env(t);
  assert.deepEqual(priority.availableSources(), ['D', 'P', 'Y']);
  assert.deepEqual(registry.listStates().map((row) => row.source), ['D', 'K', 'P', 'Y']);
  assert.equal(registry.getState('G'), undefined);
});

test('960 设置路由的真实出料不含 G', (t) => {
  const { db, priority } = env(t);
  const routes = createSettingsRoutes({ priority, db, prefs: createUiPrefs(db) });
  const route = routes.find((entry) => entry.method === 'GET' && entry.path === '/api/settings/source-priorities');
  const body = route.handler();
  assert.deepEqual(body.image, ['P', 'Y', 'D']);
  assert.equal(body.available.includes('G'), false);
  assert.equal(body.movable.includes('G'), false);
});

test('960 平台客户端工厂对 G 无实现体；真实来源仍有实现体', (t) => {
  const { clientFor } = env(t);
  assert.equal(clientFor('G'), null);
  assert.notEqual(clientFor('P'), null);
  assert.notEqual(clientFor('Y'), null);
  assert.notEqual(clientFor('D'), null);
});
