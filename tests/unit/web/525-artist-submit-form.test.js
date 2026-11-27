// B09 整改 r15／r18（seq 525 / G546）：重试必须沿用该次提交的形态（URL／名称类），
// 形态只由会话的 submit 判定一次，retry 不再按文本重新判形态。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getPanelUi, setPanelMode, setPanelOpen, setPanelSearch, setViewingArtist } from '../../../src/web/shell/store.js';
import { onSubmitOf, sessionFor } from './525-search-bind.js';

const SOURCE = fs.readFileSync(new URL('../../../src/web/artist-panel/ArtistPanel.vue', import.meta.url), 'utf8');
const HOME_URL = 'https://example.com/artworks/1';

function panelOf(fetchImpl) {
  const ui = getPanelUi();
  const { session } = sessionFor({ artists: [], fetchImpl });
  const panel = { session, ui, retry() { return session.retry(); } };
  panel.onSubmit = onSubmitOf(SOURCE, setPanelMode).bind(panel);
  return panel;
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

function resetPanel() {
  setPanelOpen(false);
  setPanelSearch('');
  setViewingArtist(null);
}

function queue(urls) {
  const fetchImpl = (url) => new Promise((resolve, reject) => {
    urls.push({ url, resolve, reject });
  });
  return fetchImpl;
}

const kindOf = (url) => (url === '/api/identify' ? 'identify' : 'panel');

test('525 形态：URL 识别失败后重试仍走链接识别', async () => {
  const calls = [];
  const panel = panelOf(queue(calls));
  resetPanel();
  panel.onSubmit(HOME_URL);
  assert.equal(kindOf(calls[0].url), 'identify');
  calls[0].reject(new Error('HTTP 500'));
  await tick();
  assert.notEqual(panel.session.state.error, '');
  panel.retry();
  assert.equal(kindOf(calls[1].url), 'identify', '重试不得退化为名称检索');
  assert.equal(calls[1].url, '/api/identify');
});

test('525 形态：名称／UID 检索失败后重试仍走原形态', async () => {
  const calls = [];
  const panel = panelOf(queue(calls));
  resetPanel();
  panel.onSubmit('Y:777');
  assert.equal(kindOf(calls[0].url), 'panel');
  calls[0].reject(new Error('HTTP 500'));
  await tick();
  assert.notEqual(panel.session.state.error, '');
  panel.retry();
  assert.equal(kindOf(calls[1].url), 'panel', '重试不得改为链接识别');
  assert.match(calls[1].url, /^\/api\/artist-panel\?q=Y%3A777$/);
});

test('525 形态：URL 与名称检索交错失败，各自重试不串形态', async () => {
  const calls = [];
  const panel = panelOf(queue(calls));
  resetPanel();
  const submitAndFail = async (text) => {
    const before = calls.length;
    panel.onSubmit(text);
    assert.equal(calls.length, before + 1);
    calls[before].reject(new Error('HTTP 500'));
    await tick();
    assert.notEqual(panel.session.state.error, '');
    panel.retry();
    return kindOf(calls[calls.length - 1].url);
  };
  assert.equal(await submitAndFail(HOME_URL), 'identify');
  assert.equal(await submitAndFail('Y:777'), 'panel');
  assert.equal(await submitAndFail(HOME_URL), 'identify');
});
