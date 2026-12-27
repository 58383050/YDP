// seq 196 / G-CAND-204：后台自动解决最后异常画师待办后自动退出筛选并一次性简短提示（3 秒、左侧结果区顶部），
// 失败读取与回放不得误触；提示不改勾选、不移动当前画师、不打开 F13。
// 读面一律经生产 read()（stubOpenItems 供给响应），不使用测试专用回退入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import { artistRow, createArtistPanel, flush, stubOpenItems } from './_artist-panel-harness.mjs';

const ARTISTS = [artistRow(1, 's1')];

function resolvedRow() {
  return artistRow(1, null, { accounts: [{ health: { faults: [], resolvedIssues: ['s1'] } }] });
}

function stubFetch(handler) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  return () => { globalThis.fetch = original; };
}

test('196 后台真实清零后退出筛选并只给一次简短提示，不额外动作', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { viewingArtistId: 1 } });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1'];
    vm.feed.observe(); // 进入异常筛选时的基线（生产入口 enterException）
    await flush(vm);
    vm.panel.artists = [resolvedRow()];
    open.next([]);
    await vm.feed.read();
    await flush(vm);
    assert.equal(ui.panelMode, 'search');
    assert.deepEqual(calls.notice, ['待确认事项已全部解决']);
    assert.equal(vm.noticeText, '待确认事项已全部解决');
    assert.deepEqual(calls.scrolled, []);
    assert.deepEqual(calls.viewing, []);
    assert.equal(ui.panelPopover, null);
  } finally {
    open.restore();
    dispose();
  }
});

test('196 读取失败不退出、不提示（不把失败当清零）', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  const restore = stubFetch(async () => { throw new Error('network'); });
  try {
    vm.openSubjects = ['s1'];
    vm.feed.observe();
    await vm.feed.read();
    await flush(vm);
    assert.equal(ui.panelMode, 'exception');
    assert.deepEqual(calls.notice, []);
    assert.deepEqual(vm.openSubjects, ['s1']);
  } finally {
    restore();
    dispose();
  }
});

test('196 迟到响应回放不得误触清零提示', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  const pending = [];
  const restore = stubFetch(() => new Promise((resolve) => pending.push(resolve)));
  try {
    vm.openSubjects = ['s1'];
    vm.feed.observe();
    const stale = vm.feed.read();
    const fresh = vm.feed.read();
    pending[1]({ ok: true, json: async () => ({ items: [{ item: { id: 1, subjectKey: 's1' } }] }) });
    await fresh;
    pending[0]({ ok: true, json: async () => ({ items: [] }) });
    await stale;
    await flush(vm);
    assert.equal(ui.panelMode, 'exception');
    assert.deepEqual(calls.notice, []);
  } finally {
    restore();
    dispose();
  }
});

test('196/F-05 面板先替换行、后触发后台重取：读取前的旧集合仍参与清零判定', async () => {
  // 生产顺序：main.js 先提交新 panel（pendingArchive 消失），ArtistPanel 的 panel watcher 才读待办；
  // 读取时已算不出「读取前的行」，前值必须来自上一次观测（observe 的基线）。
  const artists = [artistRow(1, null, { pendingArchive: true })];
  const { vm, ui, calls, dispose } = createArtistPanel({ artists, mode: 'exception' });
  const open = stubOpenItems();
  try {
    vm.openSubjects = [];
    vm.feed.observe();
    await flush(vm);
    open.next([]);
    await vm.feed.read();
    await flush(vm);
    assert.equal(ui.panelMode, 'exception', '唯一异常仍在（行带 pendingArchive）：不退出');

    vm.panel.artists = [artistRow(1, null, { pendingArchive: false })];
    open.next([]);
    // 直接调用同一 watcher 主体（Vue 在 panel prop 变化时就是这么触发）；
    // 断言的是「行已先被替换」这一生产前提下读取仍能识别旧集合。
    vm.$options.watch.panel.call(vm);
    await new Promise((resolve) => setTimeout(resolve, 10));
    await flush(vm);
    assert.equal(ui.panelMode, 'search', '旧集合非空、新集合归零 → 退出筛选');
    assert.deepEqual(calls.notice, [], '待归档标记消失不能证明后台自动解决');
  } finally {
    open.restore();
    dispose();
  }
});

test('196/F-05 人工审核结论清零：静默退出，不发后台清零说明（G-CAND-204 只限后台）', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { viewingArtistId: 1 } });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1'];
    vm.feed.observe();
    open.next([]);
    await vm.feed.read({ source: 'manual' });
    await flush(vm);
    assert.equal(ui.panelMode, 'search', '真实归零仍退出筛选');
    assert.deepEqual(calls.notice, [], '人工清零不出现「待确认事项已全部解决」的 3 秒说明');
    assert.equal(vm.noticeText, '');
  } finally {
    open.restore();
    dispose();
  }
});

test('196/F-05 生产 review 事件来源决定出口：background 给说明，manual 静默', async () => {
  const settle = async (vm) => {
    await new Promise((resolve) => setTimeout(resolve, 10));
    await flush(vm);
  };
  const open = stubOpenItems();
  const background = createArtistPanel({
    artists: [artistRow(1, 's1')],
    mode: 'exception',
    mountHooks: true,
  });
  try {
    assert.equal(background.reviewListeners.length, 1, 'mounted 只订阅一次 review-changed');
    background.vm.openSubjects = ['s1'];
    background.vm.feed.observe();
    open.next([]);
    background.vm.panel.artists = [resolvedRow()];
    background.reviewListeners[0](1, 'background');
    await settle(background.vm);
    assert.equal(background.ui.panelMode, 'search');
    assert.deepEqual(background.calls.notice, ['待确认事项已全部解决'], '后台清零给一次说明');
  } finally {
    background.dispose();
  }

  const manual = createArtistPanel({
    artists: [artistRow(1, 's1')],
    mode: 'exception',
    mountHooks: true,
  });
  try {
    manual.vm.openSubjects = ['s1'];
    manual.vm.feed.observe();
    open.next([]);
    manual.reviewListeners[0](2, 'manual');
    await settle(manual.vm);
    assert.equal(manual.ui.panelMode, 'search', '人工清零仍退出筛选');
    assert.deepEqual(manual.calls.notice, [], '人工清零静默退出');
  } finally {
    manual.dispose();
    open.restore();
  }
});

test('196 同批尚有待归档标记消失，单条探活恢复不能证明全部解决', async () => {
  const { vm, calls, dispose } = createArtistPanel({
    artists: [artistRow(1, 's1', { pendingArchive: true })], mode: 'exception',
  });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1'];
    vm.feed.observe();
    vm.panel.artists = [resolvedRow()];
    open.next([]);
    await vm.feed.read();
    assert.deepEqual(calls.notice, []);
  } finally {
    open.restore();
    dispose();
  }
});
