import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, renderSfc, byTestId, styleRules } from '../web/_notification-sfc.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };
import { DOWNLOAD_TIERS } from '../../../src/shared/download-tiers.js';
import { currentOperationNotice } from '../../../src/web/shell/operation-notice.js';
import * as actions from '../../../src/web/waterfall/download-actions.js';
import { downloadRequest } from '../../../src/web/waterfall/preview-model.js';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';

test('708 shared download trigger sends no tier on click and keeps all four choices', () => {
  const options = loadSfc('waterfall/DownloadTierMenu.vue', { tokens, DOWNLOAD_TIERS });
  for (const direction of ['up', 'down']) {
    const { vm, tree } = renderSfc(options, { direction, testidPrefix: 'download', buttonClass: 'button' });
    const received = [];
    vm.$on('select', value => received.push(value));
    vm.$refs.trigger = { focus() {} };
    const click = node => node.data.on.click({ stopPropagation() {}, detail: 1 });
    click(byTestId(tree, 'download')[0]);
    for (const tier of DOWNLOAD_TIERS) {
      vm.open = true;
      click(byTestId(vm._render(), 'download-' + tier)[0]);
    }
    assert.deepEqual(received, [null, 2, 3, 4, 5]);
  }
});

test('REQ-D019-1 rotate inherits the white action bar color without an inline override', () => {
  const options = loadSfc('waterfall/CardActions.vue', { DownloadTierMenu: {}, RotateIcon: {},
    downloadIcon: '', launchIcon: '', postPageHref: () => null });
  const { tree } = renderSfc(options, { card: {} });
  assert.equal(byTestId(tree, 'card-rotate')[0].data.style, undefined);
  const rules = new Map(styleRules('waterfall/CardActions.vue'));
  assert.match(rules.get('.posts-image-actions'), /color: var\(--wf-mask-text\)/);
  assert.match(rules.get('.posts-image-actions ::v-deep .card-act'), /color: inherit/);
  assert.equal(tokens.waterfall.maskTextColor, '#fff');
});

test('699/708 详情 2/3/4/5 发强制下载，开始下载提示恰好一秒，页码隔离', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { methods } = loadSfc('waterfall/PreviewDialog.vue', {
    PreviewToolbar: {}, PreviewImage: {}, VIcon: {}, downloadRequest, rotationOf: () => 90, ...actions,
  });
  const card = { workId: 907, pageKey: 'p1', relPath: '画师甲/907_p1.jpg' };
  const vm = { card };
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    sent.push(JSON.parse(init.body));
    return Response.json({ created: true });
  });
  for (const tier of [2, 3, 4, 5]) {
    const request = methods.onDownload.call(vm, tier);
    assert.equal(actions.submissionState(card), 'submitting');
    assert.equal(actions.submissionState({ ...card, pageKey: 'p0' }), undefined);
    await request;
    assert.deepEqual(sent.at(-1), { workId: 907, pageKey: 'p1', tier, angle: 90, force: true });
    assert.equal(actions.submissionState(card), undefined);
    assert.equal(vm.notice, '');
    assert.equal(currentOperationNotice().text, '开始下载');
    t.mock.timers.tick(999);
    assert.equal(currentOperationNotice().text, '开始下载');
    t.mock.timers.tick(1);
    assert.equal(currentOperationNotice(), null);
  }
});

test('645/652 正在提交、已存在、失败、暂停、取消均有真实提示', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const card = { workId: 42 };
  for (const [taskState, label] of Object.entries({
    submitting: '正在提交…', exists: '✔ 已存在', failed: '✘ 下载失败', paused: '已暂停', cancelled: '已取消',
  })) assert.equal(statusBadge({ taskState }).label, label);
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ reason: 'local_complete' }));
  await actions.submitDownload(card);
  assert.equal(actions.submissionState(card), 'exists');
  fetch.mock.mockImplementation(async () => Response.json({ error: 'offline' }, { status: 503 }));
  await actions.submitDownload(card);
  assert.equal(actions.submissionState(card), 'failed');
  t.mock.timers.runAll();
  assert.equal(actions.submissionState(card), undefined);
});
