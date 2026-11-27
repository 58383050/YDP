// B09 整改 r10／r18（seq 525 / G546）：点击定位意图由 B09 入口显式传入、消费一次即失效；
// 重试保持本次目标；普通检索重开不读长期查看状态。定位反馈走 note，读取失败才进 error。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Vue from 'vue';
import { getPanelUi, setPanelOpen, setPanelSearch, setViewingArtist } from '../../../src/web/shell/store.js';
import { openArtistTarget } from '../../../src/web/misc-search/open-artist.js';
import { onArtistFocus } from '../../../src/web/misc-search/artist-focus.js';
import { sessionFor } from './525-search-bind.js';

const SOURCE = fs.readFileSync(new URL('../../../src/web/artist-panel/ArtistPanel.vue', import.meta.url), 'utf8');

function emptyStateOf() {
  const start = SOURCE.indexOf('    emptyState() {');
  const end = SOURCE.indexOf('    emptyErrorText() {');
  assert.ok(start >= 0 && end > start, 'emptyState 仍在组件里');
  return Function(`return ({${SOURCE.slice(start, end)}}).emptyState;`)();
}

function harnessOf({ artists, fetchImpl, ui, visible }) {
  const { session, focused } = sessionFor({ artists, fetchImpl, visible });
  const vm = { search: session.state, panelState: 'ready', ui };
  return { session, focused, vm };
}

const ok = (ids) => async () => ({ ok: true, json: async () => ({ artists: ids.map((artistId) => ({ artistId })) }) });
const okThen = (ids) => { let first = true; return async () => { if (first) { first = false; throw new Error('HTTP 500'); } return ok(ids)(); }; };
const ui = (patch = {}) => ({ panelMode: 'search', panelSearch: '', viewingArtistId: null, ...patch });

const ARTISTS = [
  { artistId: 1, name: 'Real', accounts: [{ platform: 'Y', accountUid: '777' }] },
  { artistId: 2, name: 'Alias Y:777', accounts: [{ platform: 'P', accountUid: '777' }] },
];
const ALIAS_ONLY = [ARTISTS[1]];

test('525 定位：UID 命中 1 位而名称另命中时，按稳定 ID 定位并如实说明', async () => {
  const { session, focused } = harnessOf({ artists: ARTISTS, fetchImpl: ok([2]), ui: ui(), visible: [1, 2] });
  await session.submit('Y:777');
  assert.deepEqual([...session.state.uidHits], [1], '稳定 ID 命中本地已入库账号');
  assert.deepEqual(focused, [1], '按点击携带的稳定身份定位，不按名称命中改指');
  assert.match(session.state.note, /名称另命中 1 位/);
  assert.equal(session.state.error, '', '定位说明不是读取失败');
});

test('525 定位：只有名称单命中时仍定位到该位', async () => {
  const { session, focused } = harnessOf({ artists: ARTISTS, fetchImpl: ok([1]), ui: ui(), visible: [1] });
  await session.submit('Real');
  assert.deepEqual(focused, [1]);
  assert.equal(session.state.error, '');
});

test('525 定位：零命中属正常无匹配，不落读取失败空态', async () => {
  const { session, vm } = harnessOf({ artists: ARTISTS, fetchImpl: ok([]), ui: ui(), visible: [] });
  await session.submit('nope');
  assert.deepEqual([...session.state.hits], []);
  assert.equal(session.state.error, '');
  assert.equal(emptyStateOf().call(vm), 'ready');
});

test('525 定位：目标在当前结果中不可见时如实反馈', async () => {
  const { session } = harnessOf({ artists: ARTISTS, fetchImpl: ok([1]), ui: ui(), visible: [] });
  await session.submit('Real');
  assert.match(session.state.note, /不可见/);
  assert.equal(session.state.error, '');
});

test('525 定位：点击携带的画师 ID 不在当前侧栏快照且同名命中他人时，不静默改指', async () => {
  const { session, focused } = harnessOf({ artists: ARTISTS, fetchImpl: ok([2]), ui: ui({ viewingArtistId: 1 }), visible: [2] });
  await session.submit('Y:777', 1);
  assert.deepEqual(focused, [], '目标不可见就不定位到别的画师');
  assert.match(session.state.note, /#1.*不在当前结果中/);
  assert.equal(session.state.error, '');
});

test('525 定位：首次读取失败后重试保持点击目标，不滚到名称命中', async () => {
  const { session, focused } = harnessOf({ artists: ALIAS_ONLY, fetchImpl: okThen([2]), ui: ui({ viewingArtistId: 1 }), visible: [2] });
  await session.submit('Y:777', 1);
  assert.equal(session.state.error, '检索失败，请重试');
  assert.equal(session.state.focusId, 1, '失败一次不丢本次点击目标');
  await session.retry();
  assert.deepEqual(focused, [], '目标 #1 不可见，不得改指名称命中的 #2');
  assert.match(session.state.note, /#1.*不在当前结果中/);
  assert.equal(session.state.error, '');
});

test('525 定位：普通 UID 检索重开只按本次检索命中，不读长期查看对象', async () => {
  const artists = [{ artistId: 3, name: 'Other', accounts: [{ platform: 'Y', accountUid: '888' }] }];
  const panelUi = ui({ panelSearch: 'Y:888', viewingArtistId: 1 });
  const { session, focused } = harnessOf({ artists, fetchImpl: ok([3]), ui: panelUi, visible: [3] });
  session.restore(panelUi.panelSearch, panelUi.panelMode, true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(focused, [3], '精确 UID 命中不被旧查看对象挡住');
  assert.equal(session.state.note, '');
  assert.equal(session.state.error, '');
});

test('525 定位：B09 点击入口发布的定位请求在下一 tick 交付给已挂载侧栏', async () => {
  const seen = [];
  const off = onArtistFocus((request) => seen.push(request));
  setPanelOpen(false);
  await openArtistTarget({ kind: 'artist-panel', artistId: 1, term: 'Y:777' });
  await Vue.nextTick();
  assert.deepEqual(seen, [{ artistId: 1, term: 'Y:777' }], '请求独立于查看状态，按点击边界交付');
  assert.equal(getPanelUi().viewingArtistId, 1, '长期查看状态仍按既有语义保留');
  off();
  await openArtistTarget({ kind: 'artist-panel', artistId: 2, term: 'Y:888' });
  await Vue.nextTick();
  assert.equal(seen.length, 1, '取消订阅后不再接收');
  setPanelOpen(false);
  setPanelSearch('');
  setViewingArtist(null);
});
