// seq 76（G-CAND-82）：新图源默认排到三条序列队尾；用户可分别调整其相对位置，
// 但既有 P/Y/D 的相对次序严格保留——图片 P>Y>D，名称与标签 Y>D>P。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-76-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('76 三条序列的既有 P/Y/D 次序与规则一致', (t) => {
  const resolver = createPriorityResolver(freshDb(t));
  assert.deepEqual(resolver.orderFor('image'), ['P', 'Y', 'D']);
  assert.deepEqual(resolver.orderFor('name'), ['Y', 'D', 'P']);
  assert.deepEqual(resolver.orderFor('tag'), ['Y', 'D', 'P']);
});

test('76 新来源默认三条队尾；可分别插入各维，旧三源子序列不可逆序', (t) => {
  const resolver = createPriorityResolver(freshDb(t));
  resolver.registerNewSource('X');
  assert.deepEqual(resolver.orderFor('image'), ['P', 'Y', 'D', 'X']);
  assert.deepEqual(resolver.orderFor('name'), ['Y', 'D', 'P', 'X']);
  assert.deepEqual(resolver.orderFor('tag'), ['Y', 'D', 'P', 'X']);

  resolver.reorder('image', ['P', 'X', 'Y', 'D']);
  resolver.reorder('tag', ['Y', 'X', 'D', 'P']);
  assert.deepEqual(resolver.orderFor('image'), ['P', 'X', 'Y', 'D']);
  assert.deepEqual(resolver.orderFor('name'), ['Y', 'D', 'P', 'X'], '各维独立，不联动');
  assert.deepEqual(resolver.orderFor('tag'), ['Y', 'X', 'D', 'P']);

  assert.throws(() => resolver.reorder('image', ['Y', 'P', 'D', 'X']), /irreversible_subsequence/);
  assert.throws(() => resolver.reorder('tag', ['D', 'Y', 'P', 'X']), /irreversible_subsequence/);
  assert.throws(() => resolver.reorder('name', ['P', 'Y', 'D', 'X']), /irreversible_subsequence/);
});

test('76 未验收源不进可选枚举；验收通过后才可移动', (t) => {
  const db = freshDb(t);
  const resolver = createPriorityResolver(db);
  resolver.registerNewSource('X');
  assert.deepEqual(resolver.availableSources(), ['D', 'P', 'Y']);
  assert.deepEqual(resolver.movableSources(), []);
  db.prepare("UPDATE source_adapter SET state = 'active' WHERE source = 'X'").run();
  assert.deepEqual(resolver.availableSources(), ['D', 'P', 'X', 'Y']);
  assert.deepEqual(resolver.movableSources(), ['X']);
});
