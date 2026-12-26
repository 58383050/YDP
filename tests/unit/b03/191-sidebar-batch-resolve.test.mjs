// seq 191 / F-05：提示批次（G199）的完成不依赖可销毁的左侧组件——左侧持续关闭、右侧常驻时，
// 批次对象全部解决后同样按普通区既有完成规则收口（置空 → watcher 把卡转成已解决、可清理）。
// 判定复用同一份开放待办读面与同一异常集合函数（panel-model.exceptionIdSet / batchResolved）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc } from '../web/_notification-sfc.js';
import { batchResolved, exceptionIdSet, todoSubjects } from '../../../src/web/artist-panel/panel-model.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const row = (artistId, issue) => ({
  artistId,
  name: `画师${artistId}`,
  accounts: issue === null ? [] : [{ platform: 'p', accountUid: `u${artistId}`, health: { faults: [{ issue }] } }],
});

// 只装配 checkExceptionBatch 用到的方法依赖：读面由用例供给响应，批次写入记录到 calls。
function harness({ batch, artists, read }) {
  const calls = { cleared: 0, reads: 0 };
  const options = loadSfc('shell/NotificationSidebar.vue', {
    tokens,
    parseHash: () => ({}),
    fetchNotifications: async () => ({ runId: 1, cards: [] }),
    getNotificationsUi: () => ({ model: { units: [] }, visibleKeys: [], expanded: false, runId: null, revision: 0 }),
    setNotificationsUi() {},
    setRestorePanelOpen() {},
    getPanelUi: () => ui,
    requestPanelLocate: () => 0,
    setExceptionNewBatch(ids) {
      calls.cleared += 1;
      ui.exceptionNew = ids === null ? null : { ids, seq: 2 };
    },
    todoSubjects,
    batchResolved,
    exceptionIdSet,
    async readOpenItems() {
      calls.reads += 1;
      return read();
    },
    selectedArtistIdsOf: () => [],
    fetchCompletedRoundsSince: async () => [],
    fetchSimilarityRound: async () => null,
    createSimilarityNotifications: () => ({
      refresh: async () => {},
      onEvent: async () => {},
      invalidateReads() {},
    }),
    applyCards: (model) => model,
    markVisibleRead: (model) => model,
    clearSolved: (model) => model,
    toggleGroup: (model) => model,
    unreadCardCount: () => 0,
    createVisibilityTracker: () => ({ observe() {}, stop() {} }),
    exceptionNewCard: () => null,
    NotificationUnit: { name: 'NotificationUnit' },
    ArchivePendingDialog: { name: 'ArchivePendingDialog' },
    BindingCandidateDialog: { name: 'BindingCandidateDialog' },
    ViewportEdge: { name: 'ViewportEdge' },
  });
  const ui = { exceptionNew: batch };
  const vm = { panelUi: ui, panel: { artists }, exceptionCheckSeq: 0 };
  vm.checkExceptionBatch = options.methods.checkExceptionBatch.bind(vm);
  return { vm, ui, calls, options };
}

test('191/F-05 左侧关闭时：批次对象仍在开放待办内 → 不置空', async () => {
  const { vm, ui, calls } = harness({
    batch: { ids: [2], seq: 1 },
    artists: [row(2, 's2')],
    read: async () => [{ item: { id: 1, subjectKey: 's2' } }],
  });
  await vm.checkExceptionBatch();
  assert.deepEqual(ui.exceptionNew, { ids: [2], seq: 1 });
  assert.equal(calls.cleared, 0);
});

test('191/F-05 左侧关闭时：批次对象全部解决 → 按普通区规则置空（卡转已解决可清理）', async () => {
  const { vm, ui, calls } = harness({
    batch: { ids: [2], seq: 1 },
    artists: [row(2, 's2')],
    read: async () => [],
  });
  await vm.checkExceptionBatch();
  assert.equal(ui.exceptionNew, null);
  assert.equal(calls.cleared, 1);
});

test('191/F-05 读面失败不清批次（不把没读到当已解决）', async () => {
  const { vm, ui, calls } = harness({
    batch: { ids: [2], seq: 1 },
    artists: [row(2, 's2')],
    read: async () => { throw new Error('open_items_read_failed'); },
  });
  await vm.checkExceptionBatch();
  assert.deepEqual(ui.exceptionNew, { ids: [2], seq: 1 });
  assert.equal(calls.cleared, 0);
});

test('191/F-05 判定期间换了新批次：不按旧批次结论清空新批次', async () => {
  let release;
  const { vm, ui, calls } = harness({
    batch: { ids: [2], seq: 1 },
    artists: [row(2, 's2')],
    read: () => new Promise((resolve) => { release = resolve; }),
  });
  const running = vm.checkExceptionBatch();
  ui.exceptionNew = { ids: [3], seq: 2 }; // 期间后台又产生新一批
  release([]);
  await running;
  assert.deepEqual(ui.exceptionNew, { ids: [3], seq: 2 }, '新批次交给它自己的判定');
  assert.equal(calls.cleared, 0);
});

test('191/F-05 无批次时不发读请求', async () => {
  const { vm, calls } = harness({ batch: null, artists: [], read: async () => [] });
  await vm.checkExceptionBatch();
  assert.equal(calls.reads, 0);
});

test('191/F-05 review-changed（ui.revision）触发同一收口判定，不另写一份', async () => {
  const { vm, ui, calls, options } = harness({
    batch: { ids: [2], seq: 1 },
    artists: [row(2, 's2')],
    read: async () => [],
  });
  let loads = 0;
  vm.load = () => { loads += 1; };
  await options.watch['ui.revision'].call(vm);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ui.exceptionNew, null, 'watcher 走同一 checkExceptionBatch');
  assert.equal(loads, 1, '通知快照仍照常重取');
  assert.equal(calls.reads, 1);
});

// F-05（审核 r4 反例）：两个真实读面的响应次序——待办 GET 先返回时画师面板可能仍是旧快照，
// 不能用旧 pendingArchive 定论；面板后续刷新必须触发同一判定复核。
test('191/F-05 待办先返回、画师面板后刷新：面板更新触发同一判定并收口', async () => {
  const { vm, ui, calls, options } = harness({
    batch: { ids: [2], seq: 1 },
    artists: [{ artistId: 2, name: '画师2', pendingArchive: true, accounts: [] }],
    read: async () => [],
  });
  vm.load = () => {};
  await options.watch['ui.revision'].call(vm);
  assert.deepEqual(ui.exceptionNew, { ids: [2], seq: 1 }, '旧画师快照仍待确认：不提前清批次');
  assert.equal(calls.reads, 1);

  // 面板 GET 随后成功：pendingArchive 已为 false，真实异常集合归零。
  vm.panel = { artists: [{ artistId: 2, name: '画师2', pendingArchive: false, accounts: [] }] };
  await options.watch.panel.call(vm);
  assert.equal(ui.exceptionNew, null, '面板刷新后按同一判定收口');
  assert.equal(calls.reads, 2);
});

// F-05（审核 r5 反例）：同一批次内两个读请求并发——后发请求确认待办仍开放、先发的空结果迟到。
// 右侧生命周期必须有请求顺序约束：迟到的旧响应不得把仍有开放待办的批次标为已解决。
test('191/F-05 同一批次响应倒序：迟到的旧空结果不清仍有开放待办的批次', async () => {
  const pending = [];
  const { vm, ui, calls } = harness({
    batch: { ids: [2], seq: 1 },
    artists: [row(2, 's2')],
    read: () => new Promise((resolve) => { pending.push(resolve); }),
  });
  const older = vm.checkExceptionBatch();
  const newer = vm.checkExceptionBatch();
  assert.equal(pending.length, 2, '两次触发各发一个读请求');

  pending[1]([{ item: { id: 1, subjectKey: 's2' } }]); // 后发：待办仍开放
  await newer;
  assert.deepEqual(ui.exceptionNew, { ids: [2], seq: 1 }, '后发读确认仍开放：不清批次');

  pending[0]([]); // 先发：空结果迟到
  await older;
  assert.deepEqual(ui.exceptionNew, { ids: [2], seq: 1 }, '迟到的旧空结果不得清批次');
  assert.equal(calls.cleared, 0);
});

// F-05：旧读先返回也不能越过在途的新读作结论——代次约束只认最新一次请求的结果。
test('191/F-05 旧读先返回：新读在途时不按旧结果清批次', async () => {
  const pending = [];
  const { vm, ui, calls } = harness({
    batch: { ids: [2], seq: 1 },
    artists: [row(2, 's2')],
    read: () => new Promise((resolve) => { pending.push(resolve); }),
  });
  const older = vm.checkExceptionBatch();
  const newer = vm.checkExceptionBatch();
  pending[0]([]); // 旧读先回空
  await older;
  assert.deepEqual(ui.exceptionNew, { ids: [2], seq: 1 }, '有更新的读在途：旧结果不作结论');
  pending[1]([{ item: { id: 1, subjectKey: 's2' } }]);
  await newer;
  assert.deepEqual(ui.exceptionNew, { ids: [2], seq: 1 }, '新读确认仍开放：不清');
  assert.equal(calls.cleared, 0);
});
