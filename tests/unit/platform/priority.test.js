// M2 单元：三序表来源优先级解析器（seq 76/1036/1072/1091/610/611；方案卷一 §1.1）。
// 判据＝落盘生效序列（不以文档比对冒充，1036 (3)）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-prio-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('1036 (3)/1091 (1) 种子序表方向：图片和标签维 Y>P>D、名称维 Y>D>P（三序列独立存在）', (t) => {
  const db = freshDb(t);
  const resolver = createPriorityResolver(db);
  assert.deepEqual(resolver.orderFor('image'), ['Y', 'P', 'D']);
  assert.deepEqual(resolver.orderFor('name'), ['Y', 'D', 'P']);
  assert.deepEqual(resolver.orderFor('tag'), ['Y', 'P', 'D']);
});

test('76 (1) 新来源登记默认三条序列队尾；1090 门控状态 pending_verification', (t) => {
  const db = freshDb(t);
  const resolver = createPriorityResolver(db);
  resolver.registerNewSource('X', { now: 1 });
  assert.deepEqual(resolver.orderFor('image'), ['Y', 'P', 'D', 'X']);
  assert.deepEqual(resolver.orderFor('name'), ['Y', 'D', 'P', 'X']);
  assert.deepEqual(resolver.orderFor('tag'), ['Y', 'P', 'D', 'X']);
  const row = db.prepare('SELECT state FROM source_adapter WHERE source = ?').get('X');
  assert.equal(row.state, 'pending_verification');
});

test('76 (2)/1091 (1) 各维独立调序互不联动：只改名称序，图片/标签落盘不变', (t) => {
  const db = freshDb(t);
  const resolver = createPriorityResolver(db);
  resolver.registerNewSource('X', { now: 1 });
  resolver.reorder('name', ['Y', 'X', 'D', 'P']); // X 可插入原有来源之间
  assert.deepEqual(resolver.orderFor('name'), ['Y', 'X', 'D', 'P']);
  assert.deepEqual(resolver.orderFor('image'), ['Y', 'P', 'D', 'X'], '图片维不受名称维调序影响');
  assert.deepEqual(resolver.orderFor('tag'), ['Y', 'P', 'D', 'X'], '标签维不受名称维调序影响');
});

test('76 (3)/1091 (2) 旧三源不可逆序：违反相对次序的配置被拒绝、落盘不变', (t) => {
  const db = freshDb(t);
  const resolver = createPriorityResolver(db);
  assert.throws(() => resolver.reorder('image', ['P', 'Y', 'D']), /irreversible_subsequence/);
  assert.throws(() => resolver.reorder('name', ['P', 'Y', 'D']), /irreversible_subsequence/);
  assert.throws(() => resolver.reorder('tag', ['Y', 'D', 'P']), /irreversible_subsequence/);
  // 判据＝落盘生效序列：拒绝后落盘不变
  assert.deepEqual(resolver.orderFor('image'), ['Y', 'P', 'D']);
  assert.deepEqual(resolver.orderFor('name'), ['Y', 'D', 'P']);
  assert.deepEqual(resolver.orderFor('tag'), ['Y', 'P', 'D']);
});

test('1091 (4)/76 (4) 可选枚举只含已验收源：K（pending_verification）不冒充可用', (t) => {
  const db = freshDb(t);
  const resolver = createPriorityResolver(db);
  assert.deepEqual(resolver.availableSources(), ['D', 'P', 'Y']);
});

test('610 (1)/611 pick：按维序取当前有效最高源，不作跨源混合', (t) => {
  const db = freshDb(t);
  const resolver = createPriorityResolver(db);
  // 标签维 Y>P>D：三源全有→Y；缺 Y→P；缺 Y 与 P→D
  assert.equal(resolver.pick('tag', (s) => ['Y', 'D', 'P'].includes(s)), 'Y');
  assert.equal(resolver.pick('tag', (s) => ['D', 'P'].includes(s)), 'P');
  assert.equal(resolver.pick('tag', (s) => ['D'].includes(s)), 'D');
  assert.equal(resolver.pick('tag', () => false), null);
  // 图片按自身序表选择（1036 (1)）
  assert.equal(resolver.pick('image', (s) => ['D', 'P'].includes(s)), 'P');
});

test('R-14 已存可移动来源的槽位在固定顺序更新后仍生效', (t) => {
  const db = freshDb(t);
  const resolver = createPriorityResolver(db);
  resolver.registerNewSource('X');
  const setPosition = db.prepare("UPDATE source_priority SET position = ? WHERE dimension = 'image' AND source = ?");
  for (const [position, source] of ['P', 'X', 'Y', 'D'].entries()) setPosition.run(position, source);
  assert.deepEqual(resolver.orderFor('image'), ['Y', 'X', 'P', 'D']);
  assert.equal(resolver.pick('image', (source) => source !== 'Y'), 'X');
  assert.deepEqual(db.prepare("SELECT source FROM source_priority WHERE dimension = 'image' ORDER BY position").all().map(({ source }) => source), ['P', 'X', 'Y', 'D']);
});
