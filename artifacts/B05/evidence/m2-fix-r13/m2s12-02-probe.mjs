// M2S12-02 判据：placeColumns 不再对已确定的列数做夹取/32 位强制转换。
// 运行：node D:/tmp/m2s12-02-probe.mjs（仓根）。
// 断言方向＝修后状态；修前红于「夹取表达式仍在」「列数 0 仍得到单列正常几何」两组。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const local = (p) => import(pathToFileURL(path.join(root, p)).href);
const log = (k, v) => console.log(k + '=' + JSON.stringify(v));

const checks = [];
const check = (name, detail, ok) => {
  checks.push({ name, ok });
  log('CHECK_' + name, { ...detail, ok });
};
const outcome = (fn) => {
  try {
    return { value: fn() };
  } catch (e) {
    return { threw: e.constructor.name };
  }
};

// ---- ① 源码：夹取/32 位强制转换清点 ----
const source = fs.readFileSync('src/web/waterfall/layout-model.js', 'utf8');
const hits = source
  .split(/\r?\n/)
  .map((line, i) => ({ line: i + 1, text: line.trim() }))
  .filter(({ text }) => /Math\.max\(\s*1\s*,\s*columns\b/.test(text) || /columns\s*\|\s*0/.test(text));
check('COLUMNS_REPAIR_SITES', { hits }, hits.length === 0);

// ---- ② 哨兵：列数 0 不再被修成「1 列的完整几何」 ----
const { placeColumns } = await local('src/web/waterfall/layout-model.js');
const zero = outcome(() => placeColumns([10, 10], 0));
check(
  'SENTINEL_COLUMNS_ZERO',
  { zero },
  'value' in zero && (!Number.isFinite(zero.value[0].top) || !Number.isFinite(zero.value[0].bottom)),
);

// ---- ③ 合法列数：几何逐值不变（期望手写，不复用同一条公式） ----
const single = placeColumns([16000, 300, 300, 300], 1);
const three = placeColumns([1000, 300, 300, 300], 3);
log('LEGAL_GEOMETRY', {
  single: single.map((s) => [s.column, s.top, s.bottom]),
  three: three.map((s) => [s.column, s.top, s.bottom]),
});
check(
  'LEGAL_GEOMETRY_UNCHANGED',
  { single: single.map((s) => [s.column, s.top, s.bottom]), three: three.map((s) => [s.column, s.top, s.bottom]) },
  JSON.stringify(single.map((s) => [s.column, s.top, s.bottom])) ===
    JSON.stringify([[0, 0, 16000], [0, 16000, 16300], [0, 16300, 16600], [0, 16600, 16900]]) &&
    JSON.stringify(three.map((s) => [s.column, s.top])) === JSON.stringify([[0, 0], [1, 0], [2, 0], [1, 300]]),
);

const failed = checks.filter((c) => !c.ok);
log('CHECKS', checks);
assert.deepEqual(failed.map((c) => c.name), []);
console.log('M2S12_02_CONTRACT: PASS');
