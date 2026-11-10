// 499 定位器单元用例（G-CAND-520(2)）：提醒须携带或可安全解析为具体记录标识，
// 不以猜测 PID 或显示名称匹配另一条记录。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHash } from '../../../src/web/shell/routes.js';

test('499 三种精确形态解析：列表、按 itemId 深链、按 sharedIssueId 深链', () => {
  assert.deepEqual(parseHash('#/review'), { page: 'review' });
  assert.deepEqual(parseHash('#/review/12'), { page: 'review', itemId: 12 });
  assert.deepEqual(parseHash('#/review/?issue=acct%3A5%3Ahomepage_404'), {
    page: 'review',
    issue: 'acct:5:homepage_404',
  });
});

test('499 定位器不猜测匹配：非精确形态一律回 home，不按名称/前缀/部分匹配定位', () => {
  for (const bad of [
    '#/review/abc',            // 非数字记录标识不猜测
    '#/review/12/pages',       // 深链后缀不猜测
    '#/review?issue=x',        // 非「/?issue=」精确形态不解析
    '#/review/?issue=',        // 空标识不猜测
    '#/review/_name_like_12',  // 显示名称不作为匹配依据
    '#/', '#', '',
  ]) {
    assert.deepEqual(parseHash(bad), { page: 'home' }, bad);
  }
});
