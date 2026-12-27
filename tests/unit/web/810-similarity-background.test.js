import test from 'node:test';
import assert from 'node:assert/strict';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { createSimilarityEventChannel } from '../../../src/web/waterfall/similarity-subscribe.js';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';
import { fetchCompletedRoundsSince, fetchSimilarityRound } from '../../../src/web/waterfall/similarity-api.js';
import { selectedArtistIdsOf } from '../../../src/web/waterfall/similarity-model.js';
import { applyCards, unreadCardCount } from '../../../src/web/shell/notification-model.js';
import { loadSfc, renderSfc, byTestId, componentsOf, readWeb, textOf } from './_notification-sfc.js';

test('810 全局 SSE 在离开画师后仍按事件轮次 GET 核实，并立即发出 A01 更新', async () => {
  const channel = createSimilarityEventChannel();
  const calls = [];
  const cards = [];
  const notifications = createSimilarityNotifications({
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    readRound: async (artistId, roundId) => {
      calls.push([artistId, roundId]);
      return { artistId, roundId: roundId ?? 7, status: roundId ? 'completed' : 'running', reordered: false, clusters: [] };
    },
    onBadge() {},
    onCard: (card) => cards.push(card),
  });
  channel.subscribe(notifications.onEvent);
  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent() {} },
    onSimilarityEvent: channel.publish,
  });
  await notifications.refresh([3], 3);
  await notifications.refresh([], null);
  await handlers['waterfall-changed']({ data: JSON.stringify({
    kind: 'similarity-complete', artistId: 3, roundId: 7, reordered: true,
  }) });
  assert.deepEqual(calls, [[3, undefined], [3, 7]]);
  assert.equal(cards.at(-1).key, 'A01:3');
  assert.equal(cards.at(-1).solved, true);
  assert.equal(cards.at(-1).reordered, false);
});

test('810 全局侧栏经实际 GET 客户端渲染 A01 徽标与完成卡，离页仍更新且不弹窗', async (t) => {
  const channel = createSimilarityEventChannel();
  const ui = { expanded: true, runId: 'run', model: { units: [] }, visibleKeys: [], revision: 0 };
  const panelUi = { viewingArtistId: null };
  const urls = [];
  let status = 'running';
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(url);
    if (url.startsWith('/api/waterfall/similarity/rounds?')) {
      return { ok: true, json: async () => ({ rounds: [], nextCompletedSeq: 0 }) };
    }
    return { ok: true, json: async () => ({
      artistId: 3, roundId: 7, status, reordered: true, clusters: [],
    }) };
  });
  const window = globalThis.window;
  globalThis.window = {};
  t.after(() => {
    if (window === undefined) delete globalThis.window;
    else globalThis.window = window;
  });
  const stub = (name) => ({ name, props: ['unit'], render: (h) => h('div') });
  const options = loadSfc('shell/NotificationSidebar.vue', {
    document: new EventTarget(),
    exceptionNewCard: () => null,
    requestPanelLocate: () => 0,
    tokens: { layout: {} },
    selectedArtistIdsOf, fetchCompletedRoundsSince, fetchSimilarityRound, createSimilarityNotifications, applyCards, unreadCardCount,
    getNotificationsUi: () => ui,
    setNotificationsUi: (patch) => Object.assign(ui, patch),
    getPanelUi: () => panelUi,
    createVisibilityTracker: () => ({ stop() {} }),
    fetchNotifications: async () => ({ runId: 'run', cards: [] }),
    NotificationUnit: stub('NotificationUnit'),
    ArchivePendingDialog: stub('ArchivePendingDialog'),
    BindingCandidateDialog: stub('BindingCandidateDialog'),
    ViewportEdge: stub('ViewportEdge'),
  });
  const { vm } = renderSfc(options, { panel: { artists: [] }, subscribeSimilarity: channel.subscribe });
  options.mounted.call(vm);
  await vm.load();
  assert.equal(byTestId(vm._render(), 'notification-similarity-count').length, 0);
  vm.panel = { artists: [{ artistId: 3, selected: true }] };
  await vm.syncSimilarity();
  let badge = byTestId(vm._render(), 'notification-similarity-count')[0];
  assert.equal(badge.data.class, 'nf-badge--red');
  assert.equal(textOf(badge), '1');
  assert.equal(componentsOf(vm._render(), 'NotificationUnit').length, 1);
  assert.deepEqual(urls, ['/api/waterfall/similarity/round?artistId=3', '/api/waterfall/similarity/rounds?artistId=3&limit=20']);

  status = 'completed';
  await channel.publish({ kind: 'similarity-complete', artistId: 3, roundId: 7, reordered: false });
  badge = byTestId(vm._render(), 'notification-similarity-count')[0];
  assert.equal(badge.data.class, 'nf-badge--green');
  assert.equal(textOf(badge), '0');
  const [unit] = componentsOf(vm._render(), 'NotificationUnit');
  assert.equal(unit.componentOptions.propsData.unit.entries[0].reordered, true);
  assert.equal(unit.componentOptions.propsData.unit.entries[0].key, 'A01:3');
  assert.deepEqual(urls, [
    '/api/waterfall/similarity/round?artistId=3',
    '/api/waterfall/similarity/rounds?artistId=3&limit=20',
    '/api/waterfall/similarity/round?artistId=3&roundId=7',
  ]);
  assert.equal(componentsOf(vm._render(), 'ArchivePendingDialog').length, 0);
  assert.equal(componentsOf(vm._render(), 'BindingCandidateDialog').length, 0);
  assert.match(readWeb('App.vue'), /<NotificationSidebar\b[^>]*:subscribe-similarity="subscribeSimilarity"/);
  assert.doesNotMatch(readWeb('shell/NotificationSidebar.vue'), /F17|<v-dialog/);
  vm.$destroy();
});
