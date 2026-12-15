// seq 60（G-CAND-65）：未来新增且验收通过的图源默认启用，可由用户单独关闭；
// 关闭只阻止该源后续发现/抓取，不删除既有数据；基础 P/Y/D 不提供逐站暂停入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createPlatformClientFactory, activeAccountsOf } from '../../../src/server/wiring/platform-clients.js';

function env(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const priority = createPriorityResolver(db);
  priority.registerNewSource('X');
  db.prepare("UPDATE source_adapter SET state = 'active', target_domain = 'https://x.example' WHERE source = 'X'").run();
  return { db, priority, registry: createAdapterRegistry(db), clientFor: createPlatformClientFactory(db) };
}

test('60 单源关闭/启用：只改状态，不删三序与管理数据', (t) => {
  const { db, priority, registry, clientFor } = env(t);
  const before = db.prepare('SELECT * FROM source_priority ORDER BY dimension, position').all();
  assert.equal(clientFor.isActive('X'), true);
  registry.disable('X');
  assert.equal(registry.getState('X').state, 'disabled');
  assert.equal(clientFor.isActive('X'), false);
  assert.deepEqual(db.prepare('SELECT * FROM source_priority ORDER BY dimension, position').all(), before);
  assert.deepEqual(priority.orderFor('image'), ['Y', 'P', 'D', 'X']);
  registry.enable('X');
  assert.equal(registry.getState('X').state, 'active');
  assert.equal(clientFor.isActive('X'), true);
});

test('60 基础 P/Y/D 不可逐站关闭；未验收源不能直接启用', (t) => {
  const { db, registry } = env(t);
  for (const base of ['P', 'Y', 'D']) {
    assert.throws(() => registry.disable(base), /base_source_not_closable/);
    assert.throws(() => registry.enable(base), /base_source_not_closable/);
  }
  assert.throws(() => registry.disable('missing'), /unknown_source/);
  db.prepare("INSERT INTO source_adapter(source,state) VALUES ('K','pending_verification')").run();
  registry.enable('K');
  assert.equal(registry.getState('K').state, 'pending_verification', '未验收源不得借启用绕过验收');
  db.prepare("UPDATE source_adapter SET state = 'disabled' WHERE source = 'X'").run();
  assert.throws(() => registry.disable('X'), /source_not_active/);
});

test('60 关闭后的源不再进入后续来源发现/抓取枚举', (t) => {
  const { db, registry, clientFor } = env(t);
  const repo = {
    listAccounts: () => [
      { artistId: 1, platform: 'P', accountUid: 'p1' },
      { artistId: 1, platform: 'X', accountUid: 'x1' },
    ],
  };
  const accountsOf = activeAccountsOf(repo, clientFor.isActive);
  assert.deepEqual(accountsOf(1).map((a) => a.platform), ['P', 'X']);
  registry.disable('X');
  assert.deepEqual(accountsOf(1).map((a) => a.platform), ['P']);
});
