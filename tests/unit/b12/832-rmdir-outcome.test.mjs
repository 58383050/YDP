import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyOperation, undoOperations, UndoFailure } from '../../../src/server/library/rename-undo.js';

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../src');

function failingRmdir(code) {
  const cause = Object.assign(new Error(`${code}: rmdir blocked`), { code });
  return { rmdirSync: () => { throw cause; }, renameSync: () => {} };
}

function failingMkdir(code, { stat } = {}) {
  const cause = Object.assign(new Error(`${code}: mkdir blocked`), { code });
  return {
    existsSync: () => false,
    mkdirSync: () => { throw cause; },
    statSync: stat ? () => stat : () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); },
  };
}

test('832 回滚 rmdir 遇 ENOTEMPTY 时抛 UndoFailure，不伪报成功', () => {
  const fsOps = failingRmdir('ENOTEMPTY');
  const operations = [{ from: '/target', to: '', kind: 'mkdir' }];

  assert.throws(
    () => undoOperations(fsOps, operations),
    (error) => error instanceof UndoFailure && error.cause?.code === 'ENOTEMPTY',
  );
});

test('832 正向 mkdir 遇显式 EEXIST 时原样抛错，不记操作日志', () => {
  const operations = [];
  const cause = Object.assign(new Error('EEXIST'), { code: 'EEXIST' });
  const fsOps = {
    existsSync: () => false,
    mkdirSync: () => { throw cause; },
    statSync: () => ({ isDirectory: () => true }),
    rmdirSync: () => { throw new Error('must-not-rmdir-preexisting'); },
  };

  assert.throws(
    () => applyOperation(fsOps, operations, { from: '', to: '/preexisting', kind: 'mkdir' }),
    (error) => error === cause,
  );
  assert.deepEqual(operations, []);
});

test('832 正向 mkdir 新建目录时记 mkdir，回滚删除本次目录', () => {
  const operations = [];
  const removed = [];
  const fsOps = {
    existsSync: () => false,
    mkdirSync: () => {},
    rmdirSync: (target) => removed.push(target),
    renameSync: () => {},
  };

  applyOperation(fsOps, operations, { from: '', to: '/created', kind: 'mkdir' });

  assert.deepEqual(operations, [{ from: '/created', to: '', kind: 'mkdir' }]);
  undoOperations(fsOps, operations);
  assert.deepEqual(removed, ['/created']);
});

test('832 正向 mkdir 遇非 EEXIST 错误时 stat 不替换原始错误', () => {
  for (const code of ['ENOTEMPTY', 'EACCES', 'EPERM', 'ENOTDIR']) {
    const operations = [];
    const fsOps = failingMkdir(code);
    assert.throws(
      () => applyOperation(fsOps, operations, { from: '', to: '/blocked', kind: 'mkdir' }),
      (error) => error?.code === code && error.message.includes(': mkdir blocked'),
      `${code} 必须原样抛出`,
    );
    assert.deepEqual(operations, []);
  }
});

test('832 正向 mkdir 的 EEXIST 目标 stat 失败时仍抛原始 EEXIST', () => {
  const operations = [];
  const fsOps = failingMkdir('EEXIST');
  assert.throws(
    () => applyOperation(fsOps, operations, { from: '', to: '/absent', kind: 'mkdir' }),
    (error) => error?.code === 'EEXIST' && error.message.includes(': mkdir blocked'),
  );
  assert.deepEqual(operations, []);
});

test('832 rmdir-source 的非空源目录保留但不阻断整批，applyOperation 无无主正向分支', () => {
  const operations = [];
  const source = failingRmdir('ENOTEMPTY');
  assert.doesNotThrow(() => applyOperation(source, operations, { from: '/source', to: '', kind: 'rmdir-source' }));
  assert.deepEqual(operations, []);
  const emptySource = failingRmdir('EEXIST');
  assert.doesNotThrow(
    () => applyOperation(emptySource, operations, { from: '/empty-source', to: '', kind: 'rmdir-source' }),
  );
  assert.deepEqual(operations, []);
  const renamerSource = fs.readFileSync(path.join(srcRoot, 'server/library/renamer.js'), 'utf8');
  const kinds = [...renamerSource.matchAll(/kind:\s*'([a-z-]+)'/g)].map((match) => match[1]);
  assert.deepEqual([...new Set(kinds)].sort(), ['barrier', 'mkdir', 'move', 'rmdir-source']);
});
