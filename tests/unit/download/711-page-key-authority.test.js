// 711/708：页键 p<n> 解释只有一处权威，选站点页与受理校验共用。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pageIndexOf } from '../../../src/server/platform/page-key.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const SERVER_DIR = path.join(ROOT, 'src', 'server');
const AUTHORITY = path.join(SERVER_DIR, 'platform', 'page-key.js');
const PAGE_KEY_LITERAL = '^p(\\d+)$';

function jsFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) jsFiles(full, acc);
    else if (entry.name.endsWith('.js')) acc.push(full);
  }
  return acc;
}

// 注释里的记录不算可执行取值来源（同 tests/unit/waterfall/single-representation.test.js 先例）。
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

test('711 页键解释唯一：具名 p<n> 取序号，其余为 null', () => {
  const table = [
    [null, null],
    [undefined, null],
    ['', null],
    ['p', null],
    ['p0', 0],
    ['p12', 12],
    ['pX', null],
    ['q1', null],
  ];
  for (const [key, expected] of table) {
    assert.equal(pageIndexOf(key), expected, `pageKey=${String(key)}`);
  }
});

test('711 页键正则唯一：src/server 除 page-key.js 外无第二份 ^p(\\d+)$ 解析', () => {
  const offenders = jsFiles(SERVER_DIR)
    .filter((file) => file !== AUTHORITY)
    .filter((file) => stripComments(fs.readFileSync(file, 'utf8')).includes(PAGE_KEY_LITERAL))
    .map((file) => path.relative(ROOT, file).split(path.sep).join('/'));
  assert.deepEqual(offenders, [], `页键解析出现第二份实现：${offenders.join(', ')}`);
});
