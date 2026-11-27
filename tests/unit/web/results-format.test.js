// B04 M5 数值/时间格式单测（439/443/446；方案 §3.2-2：格式只经 dashboard/format.js）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCount, formatWithUnit, formatVerifiedAt } from '../../../src/web/dashboard/format.js';

test('443 已核实整数英文逗号千分位；真实 0 显 0；不足千位原样；无可信值 null', () => {
  assert.equal(formatCount(12345), '12,345');
  assert.equal(formatCount(1234567), '1,234,567');
  assert.equal(formatCount(0), '0');
  assert.equal(formatCount(999), '999');
  assert.equal(formatCount(null), null);
  assert.equal(formatCount(undefined), null);
});

test('439 数值与单位同一行紧邻（42 页 / 12 个）；未知不附单位', () => {
  assert.equal(formatWithUnit(42, '页'), '42 页');
  assert.equal(formatWithUnit(12345, '个'), '12,345 个');
  assert.equal(formatWithUnit(0, '页'), '0 页', '真实零显示 0 页');
  assert.equal(formatWithUnit(null, '页'), null);
});

test('446 绝对日期与时分 YYYY-MM-DD HH:mm（不输出相对时间）', () => {
  const ts = new Date(2026, 10, 13, 9, 5, 0).getTime();
  assert.equal(formatVerifiedAt(ts), '2026-11-13 09:05');
  assert.equal(formatVerifiedAt(null), null);
  assert.equal(formatVerifiedAt(Number.NaN), null);
});
