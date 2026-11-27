// B09 整改 r12／r18（seq 525 / G546）：每次检索的响应/错误/忙状态只作用于发起它的那次检索；
// 已开侧栏切到未登记画师时，当前检索必须切到新目标，重试只针对当前目标。
import test from 'node:test';
import assert from 'node:assert/strict';
import Vue from 'vue';
import { getPanelUi, setPanelOpen, setPanelSearch, setViewingArtist } from '../../../src/web/shell/store.js';
import { openArtistTarget } from '../../../src/web/misc-search/open-artist.js';
import { onArtistFocus } from '../../../src/web/misc-search/artist-focus.js';
import { sessionFor } from './525-search-bind.js';

const ARTISTS = [
  { artistId: 1, name: 'One', accounts: [{ platform: 'Y', accountUid: '111' }] },
  { artistId: 2, name: 'Two', accounts: [{ platform: 'Y', accountUid: '777' }] },
];

const ok = (ids) => ({ ok: true, json: async () => ({ artists: ids.map((artistId) => ({ artistId })) }) });

test('525 归属：旧请求失败不得覆盖新检索的命中与提示', async () => {
  const calls = [];
  const fetchImpl = () => new Promise((resolve, reject) => calls.push({ resolve, reject }));
  const { session } = sessionFor({ artists: ARTISTS, fetchImpl });
  const older = session.submit('Y:111', 1);
  const newer = session.submit('Y:777', 2);
  calls[1].resolve(ok([2]));
  await newer;
  calls[0].reject(new Error('HTTP 500'));
  await older;
  assert.equal(session.state.term, 'Y:777');
  assert.equal(session.state.focusId, 2);
  assert.deepEqual([...session.state.hits], [2], '过期失败不得清空当前命中');
  assert.equal(session.state.error, '', '过期失败不得挂到新目标上');
  assert.equal(session.state.note, '');
  assert.equal(session.state.busy, false);
});

test('525 归属：已开面板切未登记画师后当前检索与重试都指向新词', async () => {
  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(url);
    throw new Error('HTTP 500');
  };
  const { session } = sessionFor({ artists: ARTISTS, fetchImpl });
  const ui = getPanelUi();
  const restoreSearch = (initial = false) => session.restore(ui.panelSearch, ui.panelMode, initial);
  const off = onArtistFocus((request) => session.focus(request));
  Vue.nextTick(() => restoreSearch(true));
  setViewingArtist(null);
  setPanelSearch('');
  setPanelOpen(true);
  await Vue.nextTick();

  await openArtistTarget({ kind: 'artist-panel', artistId: 1, term: 'Y:111' });
  await Vue.nextTick();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(session.state.error, '检索失败，请重试');

  await openArtistTarget({ kind: 'artist-search', term: 'Y:999' });
  await Vue.nextTick();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(getPanelUi().panelSearch, 'Y:999');
  assert.equal(session.state.term, 'Y:999', '已开面板切未登记画师必须发起当前词检索');
  assert.equal(session.state.focusId, null);
  assert.equal(session.state.error, '检索失败，请重试');

  urls.length = 0;
  await session.retry();
  assert.match(urls[0], /q=Y%3A999$/, '重试只针对当前目标');
  off();
  setPanelOpen(false);
  setPanelSearch('');
  setViewingArtist(null);
});

test('525 归属：清空后旧请求返回不得写回已清空的面', async () => {
  const calls = [];
  const fetchImpl = () => new Promise((resolve, reject) => calls.push({ resolve, reject }));
  const { session } = sessionFor({ artists: ARTISTS, fetchImpl });
  const pending = session.submit('Y:111', 1);
  session.clear();
  calls[0].resolve(ok([1]));
  await pending;
  assert.equal(session.state.term, '');
  assert.equal(session.state.focusId, null);
  assert.equal(session.state.hits, null, '取消后旧请求不得恢复命中');
  assert.equal(session.state.uidHits, null);
  assert.equal(session.state.error, '');
  assert.equal(session.state.busy, false);
});

test('525 归属：清空立即复位在途请求的忙态', async () => {
  const calls = [];
  const fetchImpl = () => new Promise((resolve, reject) => calls.push({ resolve, reject }));
  const { session } = sessionFor({ artists: ARTISTS, fetchImpl });
  const pending = session.submit('Y:111', 1);
  assert.equal(session.state.busy, true);
  session.clear();
  assert.equal(session.state.busy, false, '取消必须宣告本次在途检索失效');
  calls[0].reject(new Error('HTTP 500'));
  await pending;
  assert.equal(session.state.busy, false);
});
