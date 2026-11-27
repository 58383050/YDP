// B09 整改 r16／r18（seq 525 / D002）：未提交草稿的恢复与方法交接只走本地名称检索，不外连链接识别；
// 显式提交链接（用户提交边界）仍走识别，失败重试沿用识别形态。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getPanelUi, setPanelMode, setPanelOpen, setPanelSearch, setViewingArtist } from '../../../src/web/shell/store.js';
import { onSubmitOf, sessionFor } from './525-search-bind.js';

const SOURCE = fs.readFileSync(new URL('../../../src/web/artist-panel/ArtistPanel.vue', import.meta.url), 'utf8');
const URL_DRAFT = 'https://example.invalid/artist';

function leaveWith(vm) {
  const start = SOURCE.indexOf('    leaveException(notice) {');
  const end = SOURCE.indexOf('    // ---- 选择 / 单独查看');
  assert.ok(start >= 0 && end > start);
  return Function('setPanelMode', 'showExceptionNotice',
    `return ({${SOURCE.slice(start, end)}}).leaveException;`)(setPanelMode, () => {}).bind(vm);
}

function panelOf(fetchImpl) {
  const ui = getPanelUi();
  const { session } = sessionFor({ artists: [], fetchImpl });
  const panel = {
    session,
    ui,
    restoreSearch(initial = false) { session.restore(ui.panelSearch, ui.panelMode, initial); },
    onFocusRequest(request) { return session.focus(request); },
    retry() { return session.retry(); },
    $nextTick(callback) { callback(); },
    measure() {},
  };
  panel.onSubmit = onSubmitOf(SOURCE, setPanelMode).bind(panel);
  panel.leaveException = leaveWith(panel);
  return panel;
}

const ok = (ids) => ({ ok: true, json: async () => ({ artists: ids.map((artistId) => ({ artistId })) }) });
const tick = () => new Promise((resolve) => setImmediate(resolve));

function record() {
  const calls = [];
  const fetchImpl = (url, options = {}) => new Promise((resolve, reject) => {
    calls.push({ method: options.method ?? 'GET', url, resolve, reject });
  });
  return { calls, fetchImpl };
}

function resetPanel(term = '') {
  setPanelOpen(false);
  setPanelMode('search');
  setPanelSearch(term);
  setViewingArtist(null);
}

test('525 草稿：重开侧栏恢复未提交链接草稿不外连识别', async () => {
  const { calls, fetchImpl } = record();
  const panel = panelOf(fetchImpl);
  resetPanel(URL_DRAFT);
  panel.restoreSearch(true);
  assert.equal(calls.length, 1, '恢复应只发一次本地检索');
  assert.equal(calls[0].method, 'GET');
  assert.match(calls[0].url, /^\/api\/artist-panel\?q=/);
  calls[0].resolve(ok([]));
  await tick();
  assert.equal(panel.session.state.error, '');
});

test('525 草稿：异常筛选回普通模式恢复链接草稿不外连识别', async () => {
  const { calls, fetchImpl } = record();
  const panel = panelOf(fetchImpl);
  resetPanel(URL_DRAFT);
  panel.leaveException(true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'GET');
  assert.match(calls[0].url, /^\/api\/artist-panel\?q=https%3A/);
  calls[0].resolve(ok([]));
  await tick();
});

test('525 草稿：名称交接中的链接形状姓名不做主页识别', async () => {
  const { calls, fetchImpl } = record();
  const panel = panelOf(fetchImpl);
  resetPanel();
  panel.onFocusRequest({ artistId: null, term: URL_DRAFT });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'GET');
  assert.match(calls[0].url, /^\/api\/artist-panel\?q=/);
  calls[0].resolve(ok([]));
  await tick();
  assert.equal(panel.session.state.error, '');
});

test('525 草稿：显式提交链接仍走识别，失败重试仍是识别', async () => {
  const { calls, fetchImpl } = record();
  const panel = panelOf(fetchImpl);
  resetPanel();
  panel.onSubmit(URL_DRAFT);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/identify');
  assert.equal(calls[0].method, 'POST');
  calls[0].reject(new Error('HTTP 500'));
  await tick();
  panel.retry();
  assert.equal(calls[1].url, '/api/identify');
});
