// 112（G-CAND-119）：当前筛选后的已发布稳定序列按固定容量 40 连续切页；
// 排除项不计页号、不形成空洞；冻结视图的 seek 返回同版本页码与画面。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAGE_SIZE, pageCountOf, pageBounds, slicePage, resolveTargetPage,
} from '../../../src/server/waterfall/paging.js';
import { createSnapshotStore } from '../../../src/server/waterfall/snapshot.js';

const cards = (n) => Array.from({ length: n }, (_, i) => ({ workId: i + 1 }));

test('112 页容量固定 40、页号从 1 连续；81 条为 40/40/1 且各页不相交', () => {
  const items = cards(81);
  assert.equal(PAGE_SIZE, 40);
  assert.equal(pageCountOf(0), 1);
  assert.equal(pageCountOf(81), 3);
  const pages = [1, 2, 3].map((page) => slicePage(items, page));
  assert.deepEqual(pages.map((p) => p.length), [40, 40, 1]);
  const ids = pages.flat().map((c) => c.workId);
  assert.deepEqual(ids, items.map((c) => c.workId), '并集等于全序列且无重复');
  assert.deepEqual(pageBounds(3, 81), { start: 80, end: 81 });
});

test('112 先筛选后切页：被排除项不占位、不产生空洞页码', () => {
  const visible = cards(100).filter((card) => card.workId % 3 !== 0);
  assert.equal(visible.length, 67);
  const pages = [1, 2].map((page) => slicePage(visible, page));
  assert.deepEqual(pages.map((p) => p.length), [40, 27]);
  assert.equal(pageCountOf(visible.length), 2);
  assert.equal(pages[0].some((card) => card.workId % 3 === 0), false);
  assert.equal(pages[1].some((card) => card.workId % 3 === 0), false);
});

test('112 超界夹到真实末页；末页未确认时不夹取', () => {
  assert.deepEqual(resolveTargetPage(99, { pageCount: 3, pageCountConfirmed: true }), { page: 3 });
  assert.deepEqual(
    resolveTargetPage(99, { pageCount: 3, pageCountConfirmed: false }),
    { page: null, reason: 'last_page_unconfirmed' },
  );
  assert.deepEqual(resolveTargetPage(0, { pageCount: 3, pageCountConfirmed: true }), { page: null, reason: 'invalid_page' });
});

test('112 冻结视图 seek 同版本原子返回页码与画面；跨页不相交，旧版本拒绝', () => {
  const store = createSnapshotStore({ clock: () => 1000 });
  const head = store.freeze(cards(81), 1);
  assert.equal(head.page, 1);
  assert.equal(head.pageSize, 40);
  assert.equal(head.pageCount, 3);
  assert.deepEqual(head.items.map((c) => c.workId), cards(81).slice(0, 40).map((c) => c.workId));

  const second = store.seek({ viewId: head.viewId, version: head.version, page: 2 });
  assert.equal(second.ok, true);
  assert.equal(second.page, 2);
  assert.deepEqual(second.items.map((c) => c.workId), cards(81).slice(40, 80).map((c) => c.workId));
  assert.equal(head.items.some((c) => second.items.includes(c)), false, '两页不相交');

  assert.deepEqual(
    store.seek({ viewId: head.viewId, version: head.version + 1, page: 2 }),
    { ok: false, reason: 'stale_view' },
  );
  assert.deepEqual(
    store.seek({ viewId: head.viewId, version: head.version, page: 0 }),
    { ok: false, reason: 'invalid_page' },
  );
});
