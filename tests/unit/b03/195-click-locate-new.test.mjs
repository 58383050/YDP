// seq 195 / G-CAND-203（D016=B + D017）：新增提示在右侧通知栏【普通区】。
// 点击提示先列出本批真实新进入的各画师供用户选择；选定后才向左侧发出定位请求，
// 不自动定位首位、不轮换、不改变勾选或当前画师、不打开 F13；取消只关闭选择过程。
// 名单只含该次新增事件的画师；不可定位时如实提示。
import test from 'node:test';
import assert from 'node:assert/strict';
import Vue from 'vue/dist/vue.common.js';
import {
  applyCards, clearSolved, markVisibleRead, toggleGroup, unreadCardCount,
} from '../../../src/web/shell/notification-model.js';
import { exceptionNewCard } from '../../../src/web/shell/exception-notice.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { subjectOf, detailOf } from '../../../src/web/shell/notification-text.js';
import { parseHash } from '../../../src/web/shell/routes.js';
import { loadSfc, renderSfc, byTestId, textOf } from '../web/_notification-sfc.js';
import { artistRow, createArtistPanel, flush } from './_artist-panel-harness.mjs';
import { createExceptionFeed } from '../../../src/web/artist-panel/exception-feed.js';

const tokens = { layout: { panelWidthPx: 500, appBarHeightPx: 48, autoCloseDelayMs: 400 } };
const ARTISTS = [
  { artistId: 3, name: '画师三' },
  { artistId: 4, name: '画师四' },
  { artistId: 5, name: '画师五' },
];

function makeSidebar({ panelOpen = true, realUnit = false } = {}) {
  const calls = { locate: [], mode: [] };
  const panelUi = Vue.observable({
    panelOpen,
    exceptionIds: [3, 4, 5],
    panelMode: 'exception',
    viewingArtistId: null,
    exceptionNew: null,
    panelLocate: null,
    panelLocateResult: null,
  });
  const ui = Vue.observable({ expanded: true, model: { units: [] }, visibleKeys: [], revision: 0, runId: 'r1' });
  const stub = (name) => ({ name, render: (h) => h('div') });
  const options = loadSfc('shell/NotificationSidebar.vue', {
    tokens,
    applyCards,
    clearSolved,
    markVisibleRead,
    toggleGroup,
    unreadCardCount,
    parseHash,
    exceptionNewCard,
    createVisibilityTracker: () => ({ observe() {}, stop() {} }),
    fetchNotifications: () => new Promise(() => {}),
    getNotificationsUi: () => ui,
    selectedArtistIdsOf: () => [],
    getPanelUi: () => panelUi,
    setNotificationsUi: (patch) => Object.assign(ui, patch),
    setRestorePanelOpen: () => {},
    requestPanelLocate(artistId) {
      calls.locate.push(artistId);
      panelUi.panelLocate = { artistId, seq: calls.locate.length };
      return calls.locate.length;
    },
    NotificationUnit: realUnit
      ? loadSfc('shell/NotificationUnit.vue', { entryActionOf, subjectOf, detailOf })
      : stub('NotificationUnit'),
    ArchivePendingDialog: stub('ArchivePendingDialog'),
    BindingCandidateDialog: stub('BindingCandidateDialog'),
    ViewportEdge: stub('ViewportEdge'),
  });
  const { vm } = renderSfc(options, { panel: { artists: ARTISTS }, subscribeSimilarity: () => {} });
  return { vm, ui, panelUi, calls };
}

const batchCard = () => exceptionNewCard({ ids: [3, 4, 5], seq: 7, at: 1000 });

test('195 左侧只消费定位请求：滚到该画师并回报，不改勾选/当前画师/筛选', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({
    artists: [artistRow(3, 's3'), artistRow(4, 's4'), artistRow(5, 's5')],
    mode: 'exception',
    ui: { viewingArtistId: 3 },
  });
  try {
    vm.openSubjects = ['s4'];
    ui.panelLocate = { artistId: 4, seq: 3 };
    await flush(vm);
    assert.deepEqual(calls.scrolled, [4]);
    assert.deepEqual(ui.panelLocateResult, { seq: 3, ok: true });
    assert.equal(ui.panelLocate, null, '请求消费后清除，不重复定位');
    assert.equal(ui.viewingArtistId, 3, '不改当前查看的画师');
    assert.equal(ui.panelMode, 'exception');
  } finally {
    dispose();
  }
});

test('195 提示卡在普通区，标题与数量来自同一卡事实', () => {
  const { vm, ui } = makeSidebar();
  vm.applyExceptionCard({ ids: [3, 4, 5], seq: 7, at: 1000 });
  assert.equal(ui.model.units.length, 1);
  assert.equal(ui.model.units[0].zone, 'normal');
  assert.equal(ui.model.units[0].entries[0].count, 3);
  const card = batchCard();
  assert.deepEqual(entryActionOf(card), { kind: 'exception-new', ids: [3, 4, 5] });
});

test('195 点击提示只展开本批名单，不自动定位、不打开 F13', () => {
  const { vm, calls } = makeSidebar();
  vm.applyExceptionCard({ ids: [3, 4, 5], seq: 7, at: 1000 });
  const action = entryActionOf(batchCard());
  vm.activate(action);
  assert.deepEqual(vm.pickBatch, [3, 4, 5]);
  assert.deepEqual(calls.locate, [], '出现或展开本身不得自动定位');
  assert.equal(vm.panelUi.viewingArtistId, null);
  assert.deepEqual(vm.pickRows.map((row) => row.name), ['画师三', '画师四', '画师五']);
});

test('195 选定后才发出定位请求；左侧确认可定位才关闭选择过程', async () => {
  const { vm, panelUi, calls } = makeSidebar();
  vm.applyExceptionCard({ ids: [3, 4, 5], seq: 7, at: 1000 });
  vm.activate(entryActionOf(batchCard()));
  vm.chooseNewArtist(4);
  assert.deepEqual(calls.locate, [4], '只定位用户选定的那一位，不定位首位、不轮换');
  assert.equal(vm.pickBatch.length, 3);
  // 左侧画师列表回报：该画师仍在可定位结果内。
  panelUi.panelLocateResult = { seq: 1, ok: true };
  await vm.$nextTick();
  assert.equal(vm.pickBatch, null);
  assert.equal(vm.pickError, '');
});

test('195 画师已离开筛选时如实提示不可定位，不改筛选/勾选/当前画师', async () => {
  const { vm, panelUi } = makeSidebar();
  vm.applyExceptionCard({ ids: [3, 4, 5], seq: 7, at: 1000 });
  vm.activate(entryActionOf(batchCard()));
  vm.chooseNewArtist(5);
  panelUi.panelLocateResult = { seq: 1, ok: false };
  await vm.$nextTick();
  assert.equal(vm.pickError, '该画师已不在当前可定位结果');
  assert.equal(vm.pickBatch.length, 3, '不偷改名单，也不自动转向其他画师');
  assert.equal(panelUi.panelMode, 'exception');
  assert.equal(panelUi.viewingArtistId, null);
});

test('195 侧栏已收起（无左侧列表）时不发定位请求，直接如实提示', () => {
  const { vm, calls } = makeSidebar({ panelOpen: false });
  vm.applyExceptionCard({ ids: [3], seq: 8, at: 1000 });
  vm.activate(entryActionOf(exceptionNewCard({ ids: [3], seq: 8, at: 1000 })));
  vm.chooseNewArtist(3);
  assert.deepEqual(calls.locate, []);
  assert.equal(vm.pickError, '该画师已不在当前可定位结果');
});

test('195 取消只关闭选择过程：不发定位、不触发处理', () => {
  const { vm, calls } = makeSidebar();
  vm.applyExceptionCard({ ids: [3, 4], seq: 9, at: 1000 });
  vm.activate(entryActionOf(exceptionNewCard({ ids: [3, 4], seq: 9, at: 1000 })));
  vm.cancelPick();
  assert.equal(vm.pickBatch, null);
  assert.equal(vm.pickError, '');
  assert.deepEqual(calls.locate, []);
});

test('195 渲染：普通区出现提示卡与选择名单，标题带真实新增人数', () => {  const { vm, ui } = makeSidebar({ realUnit: true });
  vm.applyExceptionCard({ ids: [3, 4, 5], seq: 7, at: 1000 });
  vm.activate(entryActionOf(batchCard()));
  const tree = vm._render();
  const zones = byTestId(tree, 'notification-zone');
  assert.deepEqual(zones.map((zone) => zone.data.attrs['data-zone']), ['normal']);
  assert.equal(byTestId(tree, 'notification-new-pick').length, 1);
  assert.equal(byTestId(tree, 'notification-new-pick-item').length, 3);
  // 卡本身的标题与数量由 NotificationUnit 渲染（同一份卡事实）。
  const unit = ui.model.units[0];
  const unitOptions = loadSfc('shell/NotificationUnit.vue', { entryActionOf, subjectOf, detailOf });
  const { tree: unitTree } = renderSfc(unitOptions, { unit });
  assert.match(textOf(unitTree), /新增待确认画师/);
  assert.match(textOf(unitTree), /3 位/);
  assert.equal(unit.entries[0].solved, false);
});

test('195/F-05 本批对象全部解决后提示卡进入已解决，可按普通区规则清理', async () => {
  const { vm, ui, panelUi } = makeSidebar();
  // 真实链路：左侧先写入本批批次（右侧据此出卡），本批对象全部解决后批次被清空。
  panelUi.exceptionNew = { ids: [3, 4], seq: 7 };
  await vm.$nextTick();
  assert.equal(ui.model.units[0].entries[0].solved, false);
  // 左侧：本批画师全部离开异常集合 → 清空批次（真实后台/人工解决后的同一事实）。
  panelUi.exceptionNew = null;
  await vm.$nextTick();
  assert.equal(ui.model.units[0].entries[0].solved, true, '提示卡进入已解决（可清理）');
  // 普通区既有清理规则：只清已解决对象。
  const cleared = clearSolved(ui.model, 'all');
  assert.equal(cleared.units.length, 0, '已解决提示卡可被清理');
  // 清理只动会话显示，不改任何业务事实。
  assert.equal(ui.model.units.length, 1);
});

test('195/F-05 批次状态跨左侧挂载保留：重建 feed 后仍把已解决批次转成已解决', async () => {
  // 右侧提示卡与左侧挂载解耦：批次存于会话层，左侧关闭重建后仍能观测到同一批次。
  const artists = [artistRow(2, 's1')];
  const batch = { ids: [] };
  let resolved = 0;
  const state = { subjects: [], seq: {}, error: false, loaded: true, ids: [] };
  const pendingItems = [];
  const makeFeed = () => createExceptionFeed({
    state,
    artists: () => artists,
    mode: () => 'exception',
    leave: () => {},
    onNewArtists: (ids) => { batch.ids = ids; },
    onBatchResolved: () => {
      batch.ids = [];
      resolved += 1;
    },
    batchIds: () => batch.ids,
    fetchItems: () => pendingItems.splice(0),
  });

  const first = makeFeed();
  pendingItems.push({ item: { id: 10, subjectKey: 's1' } });
  await first.read();
  assert.deepEqual(batch.ids, [2], '首次挂载把本批新进入画师写入会话批次');

  // 左侧关闭（第一个实例丢弃）后重建：同一会话批次仍在。
  const second = makeFeed();
  await second.read();
  assert.equal(resolved, 1, '重建后的 feed 仍能把已解决批次转成已解决');
  assert.deepEqual(batch.ids, [], '批次清空，右侧提示卡可进入已解决');
});

// F-05：旧实例销毁后，它未完成的读取不得改写会话批次（跨挂载的迟到响应）。
test('195/F-05 左侧销毁后旧实例的迟到响应不清除新画师通知', async () => {
  const artists = [artistRow(1, 's1')];
  const batch = { ids: [] };
  let resolved = 0;
  const resolvers = [];
  const state = { subjects: [], seq: {}, error: false, loaded: true, ids: [] };
  const makeFeed = () => createExceptionFeed({
    state,
    artists: () => artists,
    mode: () => 'exception',
    leave: () => {},
    onNewArtists: (ids) => { batch.ids = ids; },
    onBatchResolved: () => {
      batch.ids = [];
      resolved += 1;
    },
    batchIds: () => batch.ids,
    fetchItems: () => new Promise((resolve) => resolvers.push(resolve)),
  });

  const oldFeed = makeFeed();
  const stale = oldFeed.read();
  // 左侧关闭重建：旧实例销毁，新实例观测到画师 2 新进入。
  oldFeed.dispose();
  artists.push(artistRow(2, 's2'));
  const newFeed = makeFeed();
  const fresh = newFeed.read();
  resolvers[1]([{ item: { id: 20, subjectKey: 's2' } }]);
  await fresh;
  assert.deepEqual(batch.ids, [2], '新实例把新画师写入会话批次');

  // 放行旧实例的迟到响应：它不得再按当前会话批次判定解决。
  resolvers[0]([]);
  await stale;
  assert.deepEqual(batch.ids, [2], '旧实例的迟到响应不得清除新画师通知');
  assert.equal(resolved, 0);
});

test('195 普通列表同 ID 不能冒充筛选命中', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: [artistRow(3,'s3')], mode: 'search' });
  try {
    ui.panelLocate = { artistId: 3, seq: 1 };
    await flush(vm);
    assert.deepEqual(calls.scrolled, []);
    assert.equal(ui.panelLocateResult.ok, false);
  } finally { dispose(); }
});
test('195 名单随有效集合缩减，缺行不生成编号选项', () => {
  const { vm, panelUi } = makeSidebar();
  panelUi.exceptionIds = [3, 6];
  vm.activate({ kind: 'exception-new', ids: [3, 4, 6] });
  assert.deepEqual(vm.pickRows.map(row => row.id), [3]);
});
