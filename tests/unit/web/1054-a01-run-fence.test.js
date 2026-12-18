import test from 'node:test';
import assert from 'node:assert/strict';
import Vue from 'vue';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { createSimilarityEventChannel } from '../../../src/web/waterfall/similarity-subscribe.js';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';
import { selectedArtistIdsOf } from '../../../src/web/waterfall/similarity-model.js';
import { applyCards, unreadCardCount } from '../../../src/web/shell/notification-model.js';
import { loadSfc, renderSfc } from './_notification-sfc.js';

function fixture(t, { selected = [] } = {}) {
  const ui = Vue.observable({ expanded: false, runId: 'old', model: { units: [] }, visibleKeys: [], revision: 0 });
  const channel = createSimilarityEventChannel();
  const oldRound = Promise.withResolvers();
  const reads = [];
  const applications = [];
  let snapshotReads = 0;
  let nextSnapshot = Promise.resolve({ runId: 'old', cards: [] });
  const getFact = (artistId, roundId) => ({
    artistId, roundId, status: 'completed', completedSeq: roundId, reordered: true, clusters: [],
  });
  const options = loadSfc('shell/NotificationSidebar.vue', {
    document: new EventTarget(),
    exceptionNewCard: () => null,
    requestPanelLocate: () => 0,
    tokens: { layout: {} },
    selectedArtistIdsOf, createSimilarityNotifications, applyCards, unreadCardCount,
    fetchSimilarityRound: async (artistId, roundId) => {
      reads.push([artistId, roundId]);
      if (artistId === 9) return oldRound.promise;
      return getFact(artistId, roundId ?? 2);
    },
    fetchCompletedRoundsSince: async () => ({ rounds: [], nextCompletedSeq: 2 }),
    getNotificationsUi: () => ui,
    setNotificationsUi: (patch) => {
      Object.assign(ui, patch);
      applications.push([ui.runId, ui.model.units.flatMap(({ entries }) => entries.map(({ key }) => key))]);
    },
    getPanelUi: () => ({ viewingArtistId: null }),
    createVisibilityTracker: () => ({ stop() {} }),
    fetchNotifications: () => {
      snapshotReads += 1;
      return nextSnapshot;
    },
    NotificationUnit: {}, ArchivePendingDialog: {}, BindingCandidateDialog: {},
    ViewportEdge: {},
  });
  const window = globalThis.window;
  globalThis.window = {};
  t.after(() => {
    if (window === undefined) delete globalThis.window;
    else globalThis.window = window;
  });
  const { vm } = renderSfc(options, {
    panel: { artists: selected.map((artistId) => ({ artistId, selected: true })) }, subscribeSimilarity: channel.subscribe,
  });
  options.mounted.call(vm);
  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent() {}, flush() {} },
    onDownload() {},
    bumpNotificationsRevision: () => { ui.revision += 1; },
    onSimilarityEvent: channel.publish,
  });
  const complete = (artistId, roundId) => handlers['waterfall-changed']({
    data: JSON.stringify({ kind: 'similarity-complete', artistId, roundId }),
  });
  t.after(() => vm.$destroy());
  return {
    ui, vm, handlers, complete, reads, applications, oldRound,
    setSnapshot: (value) => { nextSnapshot = value; },
    snapshotReads: () => snapshotReads,
    keys: () => ui.model.units.flatMap(({ entries }) => entries.map(({ key }) => key)),
  };
}

for (const eventFirst of [true, false]) {
  const label = eventFirst ? 'BEFORE_RUN_ID' : 'AFTER_RUN_ID';
  test(`${label} 1054 新运行完成卡只写入新代际，旧回执无法污染`, async (t) => {
    const { ui, vm, handlers, complete, reads, applications, oldRound, setSnapshot } = fixture(t, { selected: [7] });
    await vm.load();
    const snapshot = Promise.withResolvers();
    const old = complete(9, 3);
    assert.ok(reads.some(([id, round]) => id === 9 && round === 3));
    setSnapshot(snapshot.promise);
    const opened = handlers.open();
    const identify = () => snapshot.resolve({ runId: 'new', cards: [] });
    let live;
    if (eventFirst) {
      live = complete(7, 2);
      assert.equal(reads.some(([id, round]) => id === 7 && round === 2), false);
      oldRound.resolve({ artistId: 9, roundId: 3, status: 'completed', completedSeq: 3, clusters: [] });
      await old;
      assert.equal(ui.model.units.length, 0);
      identify();
    } else {
      identify();
      await vm.load();
      live = complete(7, 2);
      oldRound.resolve({ artistId: 9, roundId: 3, status: 'completed', completedSeq: 3, clusters: [] });
    }
    await Promise.all([opened, old, live]);
    assert.equal(ui.runId, 'new');
    assert.deepEqual(ui.model.units.flatMap(({ entries }) => entries.map(({ key, solved }) => [key, solved])), [['A01:7', true]]);
    assert.ok(applications.every(([runId, keys]) => !keys.includes('A01:9') && (runId !== 'old' || keys.length === 0)));
  });
}

for (const failFirst of [false, true]) {
  test(`F03_DOUBLE_OPEN 1054 再次 open 保留已入队事件（首次快照失败=${failFirst}）`, async (t) => {
    const { ui, vm, handlers, complete, reads, keys, setSnapshot } = fixture(t);
    await vm.load();
    const first = Promise.withResolvers();
    setSnapshot(first.promise);
    const open1 = handlers.open();
    const queued = complete(7, 2);
    if (failFirst) {
      first.reject(Error('snapshot connection closed'));
      await Promise.all([open1, queued]);
    }
    const second = Promise.withResolvers();
    setSnapshot(second.promise);
    const open2 = handlers.open();
    first.resolve({ runId: 'new', cards: [] });
    assert.deepEqual(keys(), []);
    second.resolve({ runId: 'new', cards: [] });
    await Promise.all([open1, queued, open2]);
    assert.equal(ui.runId, 'new');
    assert.deepEqual(reads, [[7, 2]]);
    assert.deepEqual(keys(), ['A01:7']);
  });
}

test('F03_NOTIFICATION_REVISION 1054 握手期间的两次修订合并为一次快照补读', async (t) => {
  const { vm, handlers, keys, setSnapshot, snapshotReads } = fixture(t);
  await vm.load();
  const stale = Promise.withResolvers();
  setSnapshot(stale.promise);
  const opening = handlers.open();
  await Vue.nextTick();
  const before = snapshotReads();
  setSnapshot(Promise.resolve({
    runId: 'old',
    cards: [{ key: 'B04:4', code: 'B04', zone: 'normal', label: 'B04', state: 'failed_retryable' }],
  }));
  handlers['notifications-changed']();
  await Vue.nextTick();
  handlers['notifications-changed']();
  await Vue.nextTick();
  stale.resolve({ runId: 'old', cards: [] });
  await opening;
  assert.equal(snapshotReads(), before + 1);
  assert.deepEqual(keys(), ['B04:4']);
});

test('1054 revision burst during ordinary refresh leaves one trailing snapshot', async t => {
  const f = fixture(t);
  await f.vm.load();
  const pending = Promise.withResolvers();
  f.setSnapshot(pending.promise);
  const initial = f.snapshotReads();
  const reading = f.vm.load();
  for (let i = 0; i < 8; i++) {
    f.ui.revision++;
    await Vue.nextTick();
  }
  assert.equal(f.snapshotReads(), initial + 1);
  pending.resolve({ runId: 'old', cards: [] });
  await reading;
  assert.equal(f.snapshotReads(), initial + 2);
});

test('1054 rapid revisions across fast responses share a bounded refresh window', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const f = fixture(t);
  await f.vm.load();
  const initial = f.snapshotReads();
  for (let i=0;i<5;i++) {
    f.ui.revision++;
    await new Promise(setImmediate);
    t.mock.timers.tick(50);
  }
  t.mock.timers.tick(250);
  assert.equal(f.snapshotReads(),initial+1);
});
