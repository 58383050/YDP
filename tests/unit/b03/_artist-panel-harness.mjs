// 画师侧栏用例夹具：按名注入依赖装出 ArtistPanel 组件选项（不渲染、不起浏览器），
// 只验证数据状态机与事件接线；行数据派生规则由 panel-model.js 纯函数在各自的 seq 用例里覆盖。
import fs from 'node:fs';
import Vue from 'vue/dist/vue.common.js';
import * as model from '../../../src/web/artist-panel/panel-model.js';
import { createPanelFeed } from '../../../src/web/artist-panel/panel-feed.js';
import { loadSfc } from '../web/_notification-sfc.js';

const TOKENS = JSON.parse(fs.readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8'));

// ArtistPanel 的 mounted/beforeDestroy 直接操作 window/document；本夹具不挂载，只补最小事件接口。
if (typeof globalThis.window === 'undefined') {
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
}
if (typeof globalThis.document === 'undefined') {
  globalThis.document = { addEventListener() {}, removeEventListener() {}, querySelector: () => null };
}

export function createArtistPanel({
  artists = [],
  societies = [],
  mode = 'search',
  added = null,
  ui: uiOverrides = {},
  mountHooks = false,
} = {}) {
  const calls = { mode: [], notice: [], viewing: [], scrolled: [], newBatch: [], locate: [] };
  const ui = Vue.observable({
    panelMode: mode,
    panelSearch: '',
    panelSort: 'name',
    panelScroll: 0,
    panelPopover: null,
    viewingArtistId: null,
    exceptionNotice: null,
    exceptionNew: null,
    panelLocate: null,
    panelLocateResult: null,
    ...uiOverrides,
  });
  const searchState = { hits: null, uidHits: null, error: '', note: '', busy: false, term: '', identify: null };
  const session = {
    state: searchState,
    filter() {},
    submit() {},
    cancel() {},
    restore() {},
    retry() {},
    closeCandidates() {},
    associate() {},
    focus() {},
  };
  const wf = Vue.observable({ societyId: null });
  const reviewListeners = [];
  const options = loadSfc('artist-panel/ArtistPanel.vue', {
    ...model,
    createPanelFeed,
    tokens: TOKENS,
    bumpSelectionRevision() {},
    getWaterfallUi: () => wf,
    clearExceptionNotice(seq) {
      if (ui.exceptionNotice !== null && ui.exceptionNotice.seq === seq) ui.exceptionNotice = null;
    },
    getPanelUi: () => ui,
    setExceptionIds(ids) { ui.exceptionIds = ids; },
    onReviewChanged: (cb) => {
      reviewListeners.push(cb);
      return () => {
        const at = reviewListeners.indexOf(cb);
        if (at >= 0) reviewListeners.splice(at, 1);
      };
    },
    setPanelMode(next) {
      calls.mode.push(next);
      ui.panelMode = next;
    },
    setPanelPopover(next) {
      ui.panelPopover = next ?? null;
    },
    setPanelSearch(text) {
      ui.panelSearch = text;
    },
    setPanelSort(sort) {
      ui.panelSort = sort;
    },
    setViewingArtist(artistId) {
      if (artistId === null) {
        ui.viewingArtistId = null;
        return;
      }
      calls.viewing.push(artistId);
      ui.viewingArtistId = artistId;
    },
    showExceptionNotice(text) {
      calls.notice.push(text);
      ui.exceptionNotice = { text, seq: calls.notice.length };
      return calls.notice.length;
    },
    setExceptionNewBatch(ids) {
      if (ids === null) {
        ui.exceptionNew = null;
        return;
      }
      calls.newBatch.push([...ids]);
      ui.exceptionNew = { ids: [...ids], seq: calls.newBatch.length };
    },
    setPanelLocateResult(seq, ok) {
      ui.panelLocateResult = { seq, ok };
    },
    clearPanelLocate(seq) {
      if (ui.panelLocate !== null && ui.panelLocate.seq === seq) ui.panelLocate = null;
    },
    PanelHeader: { name: 'PanelHeader' },
    LocalLibraryImport: { name: 'LocalLibraryImport' },
    ExceptionFilterBar: { name: 'ExceptionFilterBar' },
    PanelList: { name: 'PanelList' },
    OtherSourcesPopover: { name: 'OtherSourcesPopover' },
    ArtistRescanMenu: { name: 'ArtistRescanMenu' },
    writeSelection: async () => ({ ok: true, failed: [] }),
    onArtistFocus: () => () => {},
    search: { createSearchSession: () => session },
  });
  const Ctor = Vue.extend(options);
  // 面板记录必须是响应式的：propsData 直传时 Vue 不会观察父层数据，而本夹具要断言
  // 「来源数据变更 / 筛选变化后浮层是否跟随或关闭」这类由真实数据变化触发的行为。
  const panel = Vue.observable({ artists, societies, counts: { total: artists.length } });
  const vm = new Ctor({
    propsData: {
      panel,
      panelState: 'ready',
      added,
    },
  });
  // 定位只断言「滚到哪个画师」；真实滚动几何在 PanelList 与浏览器用例里。
  vm.scrollToArtist = (artistId) => {
    calls.scrolled.push(artistId);
    return true;
  };
  // 列表几何的默认桩：measure 会被 entries.length 变化触发的 $nextTick 调用。
  vm.$refs.list = { measure() {}, scrollerRect: () => ({ top: 0, bottom: 0 }), focusArtist: () => false };
  // 默认不跑 mounted（避免每个用例多一次读面请求）；需要验证 SSE 订阅的用例显式开启。
  if (mountHooks) {
    for (const hook of [].concat(vm.$options.mounted ?? [])) hook.call(vm);
  }
  return { vm, ui, wf, calls, searchState, session, reviewListeners, dispose: () => vm.$destroy() };
}

// 开放待办读面的网络桩：用例一律经生产 read() 走同一条请求与形状校验，不设测试专用回退入口。
// next(items) 依次供给每次读取的响应体（items 数组）；未供给即视为用例漏了响应。
export function stubOpenItems() {
  const queue = [];
  const original = globalThis.fetch;
  globalThis.fetch = async () => {
    if (queue.length === 0) throw new Error('unexpected_open_items_read');
    return { ok: true, json: async () => ({ items: queue.shift() }) };
  };
  return {
    next(items) {
      queue.push(items);
    },
    restore() {
      globalThis.fetch = original;
    },
  };
}

// 画师行：accounts[].health.faults[].issue 是异常集合与 open 待办的共享标识（seq 143）。
export function artistRow(artistId, issue, extra = {}) {
  return {
    artistId,
    name: `画师${artistId}`,
    nameRank: artistId,
    selected: false,
    accounts: issue === null ? [] : [{ platform: 'p', accountUid: `u${artistId}`, health: { faults: [{ issue }] } }],
    ...extra,
  };
}

// 等待组件内 $nextTick 链（watcher/定位回调）跑完。
export async function flush(vm) {
  await vm.$nextTick();
  await vm.$nextTick();
}

export function fakeElement(rect = { top: 10, right: 20, bottom: 30, left: 0 }) {
  return {
    isConnected: true,
    contains: () => false,
    getBoundingClientRect: () => rect,
  };
}
