// B05 M3 页码草稿解析单测（seq 114/117/1002）：两阶段解析——整串白名单＋有界数值转换。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDraft } from '../../../src/web/shell/page-input-model.js';

test('117 空串＝empty（可编辑不可提交）；全零＝invalid（页码从 1 起）', () => {
  assert.deepEqual(parseDraft(''), { kind: 'empty' });
  assert.deepEqual(parseDraft('0'), { kind: 'invalid' });
  assert.deepEqual(parseDraft('0000'), { kind: 'invalid' });
});

test('117 阶段一整串白名单：任何非 ASCII 数字字符整段拒绝，不抽取数字', () => {
  for (const text of [
    '12e1',
    '11111111111111111e1', // 前 17 位与合法大数相同，仍必须整段拒绝
    '+12',
    '-1',
    '.5',
    '1.0',
    '1 000',
    ' 12',
    '12 ',
    '第12页',
    '1,000',
    '１２', // 全角数字
    '١٢', // 阿拉伯-印度数字
    '12a',
    '1\n2',
    '1\t2',
    '\u200b12', // 零宽空格
  ]) {
    assert.deepEqual(parseDraft(text), { kind: 'invalid' }, `应拒绝：${JSON.stringify(text)}`);
  }
});

test('117 合法整数：前导零不参与计数，长前导零 + 小值仍 valid(1)', () => {
  assert.deepEqual(parseDraft('1'), { kind: 'valid', page: 1 });
  assert.deepEqual(parseDraft('0'.repeat(32) + '1'), { kind: 'valid', page: 1 });
  assert.deepEqual(parseDraft('000000000000000000123'), { kind: 'valid', page: 123 });
});

test('117/114 有界数值转换边界：15 位、16 位安全整数有效，超出判 overflow（非非法）', () => {
  assert.deepEqual(parseDraft('999999999999999'), { kind: 'valid', page: 999999999999999 });
  assert.deepEqual(parseDraft('9007199254740991'), { kind: 'valid', page: Number.MAX_SAFE_INTEGER });
  assert.deepEqual(parseDraft('9007199254740992'), { kind: 'overflow' }); // 16 位但超安全整数
  assert.deepEqual(parseDraft('9999999999999999'), { kind: 'overflow' });
  assert.deepEqual(parseDraft('10000000000000000'), { kind: 'overflow' }); // 17 位
  assert.deepEqual(parseDraft('99999999999999999999999999999999'), { kind: 'overflow' });
});

test('117 不因位数把合法大页码判非法：overflow 映射由提交侧交服务端夹取', () => {
  const parsed = parseDraft('1'.repeat(40));
  assert.equal(parsed.kind, 'overflow');
  // 契约：提交 target＝Number.MAX_SAFE_INTEGER（恒大于任何真实末页），不截短成另一页。
  assert.equal(parsed.page, undefined);
});
