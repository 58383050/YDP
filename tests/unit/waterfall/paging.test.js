// B05 M1 单元：逻辑分页纯函数（seq 112/113/114 服务端承载；G119/G120/G121）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAGE_SIZE, pageCountOf, pageBounds, slicePage, resolveTargetPage } from '../../../src/server/waterfall/paging.js';

test('113 固定40与末页', () => {
  // 每逻辑页固定 40、不可配置（G120）：常量单一定义处，无任何配置入口。
  assert.equal(PAGE_SIZE, 40);
  assert.equal(pageCountOf(0), 1);
  assert.equal(pageCountOf(1), 1);
  assert.equal(pageCountOf(40), 1);
  assert.equal(pageCountOf(41), 2);
  assert.equal(pageCountOf(126 * 40), 126);
  // 末页不足 40 正常显示（seq 113）
  const items = Array.from({ length: 45 }, (_, i) => i);
  assert.deepEqual(pageBounds(2, 45), { start: 40, end: 45 });
  assert.equal(slicePage(items, 2).length, 5);
  assert.equal(slicePage(items, 1).length, 40);
});

test('112 筛后分页边界（纯函数面）', () => {
  // 边界：[(p-1)*40, min(p*40, len))；筛除项不计入页号（由 view 集成用例覆盖生产链）。
  assert.deepEqual(pageBounds(1, 80), { start: 0, end: 40 });
  assert.deepEqual(pageBounds(2, 80), { start: 40, end: 80 });
  assert.deepEqual(pageBounds(3, 80), { start: 80, end: 80 }); // 越界页空切片
});

test('114 超大页归末页（确证后）与未确证如实报', () => {
  // 真实末页已确证：超大正整数夹取到真正末页（G121），不报错、不拼接。
  assert.deepEqual(resolveTargetPage(9999, { pageCount: 126, pageCountConfirmed: true }), { page: 126 });
  assert.deepEqual(resolveTargetPage(5, { pageCount: 126, pageCountConfirmed: true }), { page: 5 });
  // 末页未确证：不夹取、如实报「末页暂不可确认」，不把已加载页冒充末页（§14.3）
  assert.deepEqual(resolveTargetPage(9999, { pageCount: 3, pageCountConfirmed: false }), {
    page: null,
    reason: 'last_page_unconfirmed',
  });
  // 非法页码：如实拒绝
  assert.deepEqual(resolveTargetPage(0, { pageCount: 3, pageCountConfirmed: true }), { page: null, reason: 'invalid_page' });
  assert.deepEqual(resolveTargetPage(-1, { pageCount: 3, pageCountConfirmed: true }), { page: null, reason: 'invalid_page' });
  assert.deepEqual(resolveTargetPage(1.5, { pageCount: 3, pageCountConfirmed: true }), { page: null, reason: 'invalid_page' });
});
