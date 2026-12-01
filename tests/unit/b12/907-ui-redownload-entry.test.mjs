import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, renderSfc, byTestId, componentsOf } from '../web/_notification-sfc.js';
import { submitDownload, submitRedownload } from '../../../src/web/waterfall/download-actions.js';

const tokens = {
  waterfall: { cardBackground: '#000', actionButtonText: '#fff', maskTextColor: '#fff' },
};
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

test('907 卡片动作条只对已拥有作品渲染重下入口，点击发出重下意图', () => {
  const options = loadSfc('waterfall/CardActions.vue', {
    DownloadTierMenu, RotateIcon, rotate90() {}, sourceWorkHref: () => null,
    adaptiveForeground: () => '#000', tokens,
  });
  const owned = renderSfc(options, { card: { workId: 907, relPath: '画师甲/907 p0 画师甲.jpg' } });
  const emitted = [];
  owned.vm.$on('redownload', () => emitted.push('redownload'));
  const button = byTestId(owned.tree, 'card-redownload');
  assert.equal(button.length, 1);
  button[0].data.on.click({ stopPropagation() {} });
  assert.deepEqual(emitted, ['redownload']);

  const missing = renderSfc(options, { card: { workId: 907, relPath: null } });
  assert.equal(byTestId(missing.tree, 'card-redownload').length, 0);
});

test('907 详情工具条只对已拥有作品渲染重下入口，点击发出重下意图', () => {
  const options = loadSfc('waterfall/PreviewToolbar.vue', {
    DownloadTierMenu, RotateIcon, postPageHref: () => null, sourceWorkHref: () => null,
    openPostPage() {}, openSourceWork() {}, openTagPage() {}, tagHref: () => null,
    displaySourceRow: () => ({ sourcePid: '907' }), translate: (tag) => tag,
  });
  const owned = renderSfc(options, {
    card: { workId: 907, relPath: '画师甲/907 p0 画师甲.jpg', tags: [] },
    index: 0,
    total: 1,
    currentMode: 'FitToPage',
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
  });
  assert.equal(byTestId(missing.tree, 'preview-redownload').length, 0);
});

test('907 卡片把重下意图连同卡片身份转发给页面', () => {
  const CardActions = { name: 'CardActions', render: (h) => h('div') };
  const options = loadSfc('waterfall/WaterfallCard.vue', {
    CardActions,
    openSourceWork() {},
    sourceIdDisplay: () => '',
    statusBadge: () => null,
    fetchCoverBlob: async () => null,
    onCoverChanged: () => () => {},
  });
  const card = { workId: 907, pageKey: 'p0', relPath: '画师甲/907 p0 画师甲.jpg' };
  const { vm, tree } = renderSfc(options, { card, angle: 0, eager: false, showResolution: false });
  const emitted = [];
  vm.$on('redownload', (payload) => emitted.push(payload));
  const child = componentsOf(tree, 'CardActions')[0];
  assert.equal(typeof child.componentOptions.listeners.redownload, 'function');
  child.componentOptions.listeners.redownload();
  assert.deepEqual(emitted, [card]);
});
