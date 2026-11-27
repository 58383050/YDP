// seq 1 (G-CAND-01) 界面半区：来源管理的新增来源区列出缺失来源提醒与暂缓动作。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, renderSfc, byTestId, textOf, readWeb } from './_notification-sfc.js';

function reminders(state) {
  return loadSfc('artist-panel/SourceReminders.vue', {
    fetchSourceReminders: async (artistId) => {
      state.calls.push(['read', artistId]);
      return { items: state.items, nextDueInMs: null };
    },
    snoozeSourceReminder: async (artistId, platform) => {
      state.calls.push(['snooze', artistId, platform]);
      state.items = state.items.filter((item) => item.platform !== platform);
      return { until: new Date(2027, 1, 15).getTime(), count: 1 };
    },
  });
}

test('B08-1 暂缓后重取提醒并说明暂缓到哪天', async () => {
  const state = { calls: [], items: [{ platform: 'Y' }, { platform: 'D' }] };
  const options = reminders(state);
  const ctx = { ...options.data(), artistId: 3, requested: 0 };
  for (const [name, method] of Object.entries(options.methods)) ctx[name] = method.bind(ctx);
  await ctx.load();
  await ctx.snooze('Y');
  assert.deepEqual(state.calls, [['read', 3], ['snooze', 3, 'Y'], ['read', 3]]);
  assert.deepEqual(ctx.items, [{ platform: 'D' }]);
  assert.match(ctx.notice, /Y .*2027-02-15/);
  assert.equal(ctx.busy, false);
});

test('B08-1 每个缺失来源一条「暂无来源」与暂缓按钮；没有缺失时整块不出', () => {
  const options = { ...reminders({ calls: [], items: [] }), created: undefined };
  const { vm, tree } = renderSfc(options, { artistId: 3, accounts: [] });
  assert.equal(byTestId(tree, 'source-reminders').length, 0);
  vm.items = [{ platform: 'Y' }];
  const shown = vm._render();
  assert.equal(byTestId(shown, 'source-reminder').length, 1);
  assert.equal(byTestId(shown, 'source-reminder-snooze').length, 1);
  assert.match(textOf(shown), /Y：暂无来源/);
});

test('B08-1 挂在来源管理的新增来源区，账号变化即重取；不进通知侧栏', () => {
  const modal = readWeb('artist-panel/SourceManagerModal.vue');
  assert.match(modal, /<SourceReminders :artist-id="artistId" :accounts="accounts" \/>/);
  assert.match(readWeb('artist-panel/SourceReminders.vue'), /accounts\(\)\s*\{\s*this\.load\(\);/);
  assert.doesNotMatch(readWeb('shell/NotificationSidebar.vue'), /SourceReminder|snooze/i);
});

test('B08-1 原视图到期自动重取，卸载时取消后续重取', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let reads = 0;
  const options = loadSfc('artist-panel/SourceReminders.vue', {
    fetchSourceReminders: async () => {
      reads += 1;
      return reads === 1 ? { items: [], nextDueInMs: 20 } :
        { items: [{ platform: 'Y' }], nextDueInMs: 30 };
    },
  });
  const { vm } = renderSfc(options, { artistId: 3, accounts: [] });
  await Promise.resolve();
  t.mock.timers.tick(19);
  assert.equal(reads, 1);
  assert.equal(byTestId(vm._render(), 'source-reminder').length, 0);
  t.mock.timers.tick(1);
  await Promise.resolve();
  assert.equal(reads, 2);
  assert.match(textOf(vm._render()), /Y：暂无来源/);
  vm.$destroy();
  t.mock.timers.tick(30);
  assert.equal(reads, 2);
});

test('B08-1 跨自然月的期限分段等待，不溢出浏览器计时器', async () => {
  const waits = [];
  const options = loadSfc('artist-panel/SourceReminders.vue', {
    fetchSourceReminders: async () => ({ items: [], nextDueInMs: 35 * 86400_000 }),
    setTimeout: (_load, delay) => { waits.push(delay); },
  });
  const { vm } = renderSfc(options, { artistId: 3, accounts: [] });
  await Promise.resolve();
  assert.deepEqual(waits, [2 ** 31 - 1]);
  vm.$destroy();
});

test('B08-1 卸载后在途暂缓回执不重读、不重新登记计时器', async () => {
  let reply;
  let reads = 0;
  const timers = new Set();
  const options = loadSfc('artist-panel/SourceReminders.vue', {
    fetchSourceReminders: async () => { reads += 1; return { items: [], nextDueInMs: 600_000 }; },
    snoozeSourceReminder: () => new Promise((resolve) => { reply = resolve; }),
    setTimeout: () => { const handle = {}; timers.add(handle); return handle; },
    clearTimeout: (handle) => timers.delete(handle),
  });
  const { vm } = renderSfc(options, { artistId: 3, accounts: [] });
  await Promise.resolve();
  const pending = vm.snooze('Y');
  vm.$destroy();
  assert.deepEqual([reads, timers.size], [1, 0]);
  reply({ until: 600_000 });
  await pending;
  assert.deepEqual([reads, timers.size], [1, 0]);
});

test('B08-1 到期读取短暂失败后在原视图重试并重显', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let reads = 0;
  const options = loadSfc('artist-panel/SourceReminders.vue', {
    fetchSourceReminders: async () => {
      reads += 1;
      if (reads === 1) return { items: [], nextDueInMs: 20 };
      if (reads === 2) throw new Error('temporary outage');
      return { items: [{ platform: 'Y' }], nextDueInMs: null };
    },
  });
  const { vm } = renderSfc(options, { artistId: 3, accounts: [] });
  await Promise.resolve();
  t.mock.timers.tick(20);
  await Promise.resolve();
  assert.equal(reads, 2);
  assert.match(vm.error, /temporary outage/);
  t.mock.timers.tick(5000);
  await Promise.resolve();
  assert.equal(reads, 3);
  assert.equal(vm.error, '');
  assert.match(textOf(vm._render()), /Y：暂无来源/);
  vm.$destroy();
  t.mock.timers.tick(5000);
  assert.equal(reads, 3);
});
