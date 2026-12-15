import test from 'node:test';
import assert from 'node:assert/strict';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createPlatformAccess, createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';

function env(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  createPlatformAccess(db, { credentialKey: 'fixture' });
  t.after(() => db.close());
  return {
    db,
    priority: createPriorityResolver(db),
    registry: createAdapterRegistry(db),
    clientFor: createPlatformClientFactory(db),
  };
}

test('960 扩展源按 G、R34 顺序插入三序', (t) => {
  const { priority } = env(t);
  assert.deepEqual(priority.orderFor('image'), ['Y', 'P', 'D', 'G', 'R34']);
  assert.deepEqual(priority.orderFor('name'), ['Y', 'D', 'P', 'G', 'R34']);
  assert.deepEqual(priority.orderFor('tag'), ['Y', 'P', 'D', 'G', 'R34']);
});

test('960 G 与 R34 可选，K 无登记', (t) => {
  const { priority, registry } = env(t);
  assert.deepEqual(priority.availableSources(), ['D', 'G', 'P', 'R34', 'Y']);
  assert.deepEqual(registry.listStates().map((row) => row.source), ['D', 'G', 'P', 'R34', 'Y']);
  assert.equal(registry.getState('K'), undefined);
});

test('960 设置路由的真实出料包含 G', (t) => {
  const { db, priority } = env(t);
  const routes = createSettingsRoutes({ priority, db, prefs: createUiPrefs(db) });
  const route = routes.find((entry) => entry.method === 'GET' && entry.path === '/api/settings/source-priorities');
  const body = route.handler();
  assert.deepEqual(body.image, ['Y', 'P', 'D', 'G', 'R34']);
  assert.equal(body.available.includes('G'), true);
  assert.equal(body.movable.includes('G'), true);
});

test('960 平台客户端工厂启用新来源并移除旧源', (t) => {
  const { clientFor } = env(t);
  assert.equal(clientFor('K'), null);
  assert.equal(clientFor('G').origin, 'https://gelbooru.com');
  assert.equal(clientFor('R34').origin, 'https://rule34.xxx');
  assert.notEqual(clientFor('P'), null);
  assert.notEqual(clientFor('Y'), null);
  assert.notEqual(clientFor('D'), null);
});
