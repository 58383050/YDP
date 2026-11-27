import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve('.');
const modulePath = path.join(root, 'src/server/download/occupancy.js');

function search(haystack, needle) {
  return haystack.some((line) => line.includes(needle));
}

function searchSources() {
  try {
    return execFileSync('rg', ['-n', 'function targetPathForUnit\\(|function takenNamesOf\\(', 'src', 'tests'], {
      cwd: root,
      encoding: 'utf8',
    });
  } catch (error) {
    if (error.status === 1) return '';
    throw error;
  }
}

test('B06-01 / occupancy / 目标路径占用由唯一独立模块实现，且双生产链共同消费', () => {
  const grep = searchSources();
  assert.equal(grep.trim(), '', `残留重复表示或零读者模块：\n${grep}`);
  assert.equal(existsSync(modulePath), true, 'occupancy.js 是唯一权威占用查询模块');

  const occupancy = readFileSync(modulePath, 'utf8');
  assert.equal(/export function freeNameOf\s*\(/.test(occupancy), true, '占用查询必须由独立模块导出');

  const service = readFileSync(path.join(root, 'src/server/download/service.js'), 'utf8')
    .split(/\r?\n/);
  assert.equal(search(service, 'freeNameOf('), true, '准入路径未消费唯一权威');

  const worker = readFileSync(path.join(root, 'src/server/download/worker.js'), 'utf8')
    .split(/\r?\n/);
  assert.equal(search(worker, 'freeNameOf('), true, '替代回落路径未消费唯一权威');

  const naming = readFileSync(path.join(root, 'src/server/download/naming.js'), 'utf8');
  assert.equal(/freeNameOf\s*\(/.test(naming), false, '纯命名模块不得反向承载占用查询');
  assert.equal(/from\s+['"]node:fs['"]|readdirSync|statSync|nextPending|listFiles/.test(naming), false, '纯命名模块不得读取文件/任务/图库状态');
});
