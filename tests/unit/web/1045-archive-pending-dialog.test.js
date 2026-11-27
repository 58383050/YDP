// seq 1045 (G17/A03): 普通区汇总待办卡带真实数量，点击进集中处理页；逐项二次确认后
// 才经既有 PATCH /api/accounts/:id 决定，无自动归档路径。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { applyCards } from '../../../src/web/shell/notification-model.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { detailOf } from '../../../src/web/shell/notification-text.js';
import { confirmArchiveAccount, restoreAccountActive } from '../../../src/web/shell/notification-api.js';
import { loadSfc, renderSfc, byTestId } from './_notification-sfc.js';

const ITEM = { accountId: 4, artistId: 2, artistName: '甲', platform: 'P', accountUid: 'u4', displayName: 'n4' };

function dialog(calls) {
  return loadSfc('shell/ArchivePendingDialog.vue', {
    NotificationDialog: { name: 'NotificationDialog', render: (h) => h('div') },
    fetchPendingArchives: async () => { calls.push(['list']); return { items: [ITEM] }; },
    confirmArchiveAccount: async (id) => { calls.push(['archive', id]); },
    restoreAccountActive: async (id) => { calls.push(['keep', id]); },
  });
}

test('B08-1045 汇总为普通区单卡、显示未处理数量、入口指向集中处理页', () => {
  const model = applyCards({ units: [] }, buildCards({ pendingArchives: [{ id: 1 }, { id: 2 }] }), { visibleKeys: [] });
  assert.deepEqual(model.units.map((u) => [u.key, u.zone, u.entries.length]), [['A03', 'normal', 1]]);
  assert.match(detailOf(model.units[0].entries[0]), /待处理 2 项/);
  assert.deepEqual(entryActionOf(model.units[0].entries[0]), { kind: 'pending-archives' });
});

test('B08-1045 打开与选择决定都不写入；确认后才执行一次并通知重取', async () => {
  const calls = [];
  const emitted = [];
  const options = dialog(calls);
  const ctx = { ...options.data(), $emit: (name) => emitted.push(name) };
  for (const [name, method] of Object.entries(options.methods)) ctx[name] = method.bind(ctx);
  await ctx.load();
  ctx.ask(ITEM, 'archive');
  assert.deepEqual(calls, [['list']]);
  await ctx.run();
  assert.deepEqual(calls, [['list'], ['archive', 4], ['list']]);
  assert.deepEqual(emitted, ['changed']);
  assert.equal(ctx.asking, null);
  ctx.ask(ITEM, 'keep');
  await ctx.run();
  assert.deepEqual(calls.at(-2), ['keep', 4]);
});

test('B08-1045 清单逐项列出画师与来源账号，确认钮只在选定决定后出现', () => {
  const options = dialog([]);
  const { vm } = renderSfc({ ...options, created: undefined });
  vm.items = [ITEM];
  vm.loaded = true;
  const before = vm._render();
  assert.equal(byTestId(before, 'archive-pending-item').length, 1);
  assert.equal(byTestId(before, 'archive-pending-confirm').length, 0);
  vm.asking = { accountId: 4, decision: 'archive' };
  assert.equal(byTestId(vm._render(), 'archive-pending-confirm').length, 1);
});

test('B08-1045 决定只经既有账号端点，归档请求携带显式确认', async (t) => {
  const sent = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    sent.push([url, init.method, JSON.parse(init.body)]);
    return { ok: true, json: async () => ({}) };
  };
  t.after(() => { globalThis.fetch = original; });
  await confirmArchiveAccount(4);
  await restoreAccountActive(4);
  assert.deepEqual(sent, [
    ['/api/accounts/4', 'PATCH', { status: 'archived', confirmArchive: true }],
    ['/api/accounts/4', 'PATCH', { status: 'active' }],
  ]);
});
