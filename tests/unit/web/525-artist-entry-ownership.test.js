// B09 整改 r14／r18（seq 525 / G546）：检索入口收敛到同一会话归属后，点击意图与 URL 识别共用一节。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Vue from 'vue';
import { getPanelUi, setPanelMode, setPanelOpen, setPanelSearch, setViewingArtist } from '../../../src/web/shell/store.js';
import { openArtistTarget } from '../../../src/web/misc-search/open-artist.js';
import { onArtistFocus } from '../../../src/web/misc-search/artist-focus.js';
import { onSubmitOf, sessionFor } from './525-search-bind.js';

const SOURCE = fs.readFileSync(new URL('../../../src/web/artist-panel/ArtistPanel.vue', import.meta.url), 'utf8');
const ARTISTS = [
  { artistId: 1, name: 'One', accounts: [{ platform: 'Y', accountUid: '111' }] },
  { artistId: 2, name: 'Two', accounts: [{ platform: 'Y', accountUid: '777' }] },
];
const HOME_URL = 'https://example.com/artworks/1';

function panelOf(fetchImpl) {
  const ui = getPanelUi();
  const { session } = sessionFor({ artists: ARTISTS, fetchImpl });
  const panel = {
    session,
    ui,
    onFocusRequest(request) { return session.focus(request); },
    restoreSearch(initial = false) { session.restore(ui.panelSearch, ui.panelMode, initial); },
  };
  panel.onSubmit = onSubmitOf(SOURCE, setPanelMode).bind(panel);
  return panel;
}

const ok = (ids) => ({ ok: true, json: async () => ({ artists: ids.map((artistId) => ({ artistId })) }) });
const tick = () => new Promise((resolve) => setImmediate(resolve));

function resetPanel() {
  setPanelOpen(false);
  setPanelSearch('');
  setViewingArtist(null);
}

test('525 入口：关闭态未登记点击只在事件或挂载恢复一侧检索一次', async () => {
  const calls = [];
  const fetchImpl = (url) => new Promise((resolve, reject) => calls.push({ url, resolve, reject }));
  const panel = panelOf(fetchImpl);
  panel.off = onArtistFocus((request) => panel.onFocusRequest(request));
  resetPanel();
  await openArtistTarget({ kind: 'artist-search', term: 'Y:999' });
  await Vue.nextTick();
  panel.restoreSearch(true);
  assert.equal(calls.length, 1, '同一点击意图不得由事件与挂载恢复各查一次');
  calls[0].resolve(ok([2]));
  await tick();
  assert.deepEqual([...panel.session.state.hits], [2]);
  assert.equal(panel.session.state.error, '');
  panel.off();
  resetPanel();
});

test('525 入口：URL 未返回时提交空词，旧识别不得写回候选', async () => {
  const identify = [];
  const search = [];
  const fetchImpl = (url) => new Promise((resolve, reject) => {
    (url === '/api/identify' ? identify : search).push({ url, resolve, reject });
  });
  const panel = panelOf(fetchImpl);
  panel.onSubmit(HOME_URL);
  assert.equal(identify.length, 1);
  panel.onSubmit('');
  identify[0].resolve({ ok: true, json: async () => ({ state: 'registered', artistId: 1 }) });
  await tick();
  assert.equal(panel.session.state.identify, null, '取消后旧 URL 不得恢复识别候选');
  assert.equal(panel.session.state.term, '');
  assert.equal(panel.session.state.busy, false);
});

test('525 入口：并发 URL 与新检索时旧 URL 失败不得写回错误/忙态', async () => {
  const identify = [];
  const search = [];
  const fetchImpl = (url) => new Promise((resolve, reject) => {
    (url === '/api/identify' ? identify : search).push({ url, resolve, reject });
  });
  const panel = panelOf(fetchImpl);
  panel.onSubmit(HOME_URL);
  panel.onSubmit('Y:888');
  search[0].resolve(ok([2]));
  await tick();
  identify[0].reject(new Error('HTTP 500'));
  await tick();
  assert.deepEqual([...panel.session.state.hits], [2]);
  assert.equal(panel.session.state.error, '');
  assert.equal(panel.session.state.busy, false);
});
