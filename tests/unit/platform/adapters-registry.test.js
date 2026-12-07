// M3 单元：适配器注册表状态机与实例验收输入校验（seq 60/88/1090；方案卷一 §1.1）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-reg-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('1090 现状集合种子状态：P/Y/D 默认启用；K 验收前置门控（pending_verification 不冒充可用）', (t) => {
  const db = freshDb(t);
  const registry = createAdapterRegistry(db);
  const states = Object.fromEntries(registry.listStates().map((r) => [r.source, r.state]));
  assert.equal(states.P, 'active');
  assert.equal(states.Y, 'active');
  assert.equal(states.D, 'active');
  assert.equal(states.K, 'pending_verification');
  assert.equal(registry.getState('K').target_domain, 'https://konachan.com');
});

test('60 (2)(3) 未来新源单源关闭/启用往返：只动 state，记录不删；基础 P/Y/D 不提供关闭入口', (t) => {
  const db = freshDb(t);
  const registry = createAdapterRegistry(db);
  createPriorityResolver(db).registerNewSource('X');
  db.prepare("UPDATE source_adapter SET state = 'active' WHERE source = 'X'").run();
  registry.disable('X');
  assert.equal(registry.getState('X').state, 'disabled');
  assert.equal(registry.getState('P').state, 'active', '他源不变（关闭粒度＝单源）');
  registry.enable('X');
  assert.equal(registry.getState('X').state, 'active', '关-开往返记录不变');
  for (const base of ['P', 'Y', 'D']) {
    assert.throws(() => registry.disable(base), /base_source_not_closable/, `${base} 为既有基础源，不提供逐站暂停入口`);
  }
  assert.throws(() => registry.disable('NOPE'), /unknown_source/);
});

test('60 (1)/88 (2) 未验收源不进正式可用：pending_verification 源 enable 后仍待定（不绕验收）', (t) => {
  const db = freshDb(t);
  createPriorityResolver(db).registerNewSource('X');
  const registry = createAdapterRegistry(db);
  registry.enable('X');
  assert.equal(registry.getState('X').state, 'pending_verification', '未验收源不得被置为可用');
});

test('88 (1)(3) 实例登记输入校验：仅 Booru 实例 origin；普通网页/非法 URL 拒绝（非通用爬虫）', (t) => {
  const db = freshDb(t);
  const registry = createAdapterRegistry(db);
  assert.equal(registry.validateInstanceInput('https://konachan.com'), 'https://konachan.com');
  assert.throws(() => registry.validateInstanceInput('https://example.com/some/page'), /not_booru_protocol/, '带路径网页拒绝');
  assert.throws(() => registry.validateInstanceInput('ftp://konachan.com'), /not_booru_protocol/, '非 http(s) 拒绝');
  assert.throws(() => registry.validateInstanceInput('not a url'), /not_booru_protocol/);
});

// 验收流水线的阶段推进/拒绝（§11 行 12）在 tests/integration/platform/registry-verify.test.js
// 以真实 socket 假实例覆盖（legal_access/protocol_compat/auth/full_pipeline 逐段可观察）。
