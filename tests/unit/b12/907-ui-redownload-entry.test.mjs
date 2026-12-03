import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, renderSfc, byTestId } from '../web/_notification-sfc.js';
import { downloadIcon, tableSplitIcon } from '../../../src/web/material-icons.js';
import { submitDownload, submitRedownload } from '../../../src/web/waterfall/download-actions.js';

const DownloadTierMenu = { name: 'DownloadTierMenu', render: (h) => h('div') };
const RotateIcon = { name: 'RotateIcon', render: (h) => h('div') };

function withFetch(handler, run) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : null });
    return handler();
  };
  return Promise.resolve(run(calls)).finally(() => {
    globalThis.fetch = original;
  });
}

test('907 重下请求走 /api/library/redownload 且显式 force，自动下载不带 force', async () => {
  await withFetch(() => ({ ok: true, json: async () => ({ created: true }) }), async (calls) => {
    const redownload = await submitRedownload('画师甲/907 p0 画师甲.jpg');
    assert.match(redownload.notice, /人工重下/);
    assert.deepEqual(calls, [{
      url: '/api/library/redownload',
      body: { relPath: '画师甲/907 p0 画师甲.jpg', force: true },
    }]);

    calls.length = 0;
    await submitDownload({ workId: 907, pageKey: 'p0', tier: 2, angle: 0 });
    assert.equal(calls[0].url, '/api/download/request');
    assert.equal(Object.hasOwn(calls[0].body, 'force'), false, '自动路径不携带 force');
  });
});

test('907 卡片右键菜单只对已拥有作品渲染重下入口，并传出卡片身份', () => {
  const options = loadSfc('waterfall/CardContextMenu.vue', {
    sourceWorkHref: () => null, dpyAnchorOf: () => null,
  });
  const card = { workId: 907, relPath: '画师甲/907 p0 画师甲.jpg' };
  const owned = renderSfc(options, { card, x: 0, y: 0 });
  const emitted = [];
  owned.vm.$on('redownload', (payload) => emitted.push(payload));
  const button = byTestId(owned.tree, 'ctx-redownload');
  assert.equal(button.length, 1);
  button[0].data.on.click({ stopPropagation() {} });
  assert.deepEqual(emitted, [card]);

  const missing = renderSfc(options, { card: { ...card, relPath: null }, x: 0, y: 0 });
  assert.equal(byTestId(missing.tree, 'ctx-redownload').length, 0);
});

test('907 详情工具条只对已拥有作品渲染重下入口，点击发出重下意图', () => {
  const options = loadSfc('waterfall/PreviewToolbar.vue', {
    DownloadTierMenu, RotateIcon, downloadIcon, tableSplitIcon, postPageHref: () => null, sourceWorkHref: () => null,
    openPostPage() {}, openSourceWork() {}, openTagPage() {}, tagHref: () => null,
    displaySourceRow: () => ({ sourcePid: '907' }), translate: (tag) => tag,
  });
  const owned = renderSfc(options, {
    card: { workId: 907, relPath: '画师甲/907 p0 画师甲.jpg', tags: [] },
    index: 0,
    total: 1,
    currentMode: 'FitToPage',
    artistName: '',
  });
  const emitted = [];
  owned.vm.$on('redownload', () => emitted.push('redownload'));
  const button = byTestId(owned.tree, 'preview-redownload');
  assert.equal(button.length, 1);
  button[0].data.on.click({ stopPropagation() {} });
  assert.deepEqual(emitted, ['redownload']);

  const missing = renderSfc(options, {
    card: { workId: 907, relPath: null, tags: [] },
    index: 0,
    total: 1,
    currentMode: 'FitToPage',
    artistName: '',
  });
  assert.equal(byTestId(missing.tree, 'preview-redownload').length, 0);
});
