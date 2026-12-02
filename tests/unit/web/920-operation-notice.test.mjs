// seq 920（R-04 / B12-DEBT-08）：视口底部全局操作提示条——右键等操作后展示、自动消失，
// 样式取冻结原件 snackbar 构件，文案单点，且与结果页 NewArtistToasts（seq 388—410）分离。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, renderSfc, byTestId, textOf, styleRules, readWeb } from './_notification-sfc.js';
import * as notice from '../../../src/web/shell/operation-notice.js';
import * as labels from '../../../src/web/shell/operation-labels.js';

const { currentOperationNotice, showOperationNotice } = notice;
const { operationMessage } = labels;

const NOTICE_LABEL = '封面缓存已清理';
const ERROR_LABEL = '清理封面缓存失败';

function noticeComponent() {
  return loadSfc('shell/OperationNotice.vue', { currentOperationNotice });
}

function classesOf(node) {
  return [node.data?.staticClass, node.data?.class].filter((value) => typeof value === 'string').join(' ');
}

test('920 提示条渲染状态文案并按 success/error 着色', () => {
  showOperationNotice('coverPurged');
  const okTree = renderSfc(noticeComponent()).tree;
  const ok = byTestId(okTree, 'operation-notice');
  assert.equal(ok.length, 1);
  assert.equal(textOf(ok[0]).trim(), NOTICE_LABEL);
  assert.match(classesOf(ok[0]), /operation-notice--success/);

  showOperationNotice('coverPurgeFailed');
  const errorTree = renderSfc(noticeComponent()).tree;
  const error = byTestId(errorTree, 'operation-notice');
  assert.equal(textOf(error[0]).trim(), ERROR_LABEL);
  assert.match(classesOf(error[0]), /operation-notice--error/);
});

test('920 提示条固定在视口底部，配色/圆角/间距取原件 snackbar 构件', () => {
  const rules = styleRules('shell/OperationNotice.vue');
  const bodyOf = (selector) => rules.find(([name]) => name === selector)?.[1] ?? '';
  const notice = bodyOf('.operation-notice');
  assert.match(notice, /position:\s*fixed/);
  assert.match(notice, /bottom:\s*0/);
  assert.match(notice, /border-radius:\s*4px/);
  assert.match(notice, /margin:\s*8px/);
  assert.match(notice, /min-width:\s*160px/);
  assert.match(notice, /color:\s*#fff/);
  assert.match(bodyOf('.operation-notice--success'), /background:\s*#4caf50/);
  assert.match(bodyOf('.operation-notice--error'), /background:\s*#ff5252/);
});

test('920 提示条超时自动消失（原件 timeout 2e3）', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  showOperationNotice('coverPurged');
  assert.equal(currentOperationNotice().text, NOTICE_LABEL);
  t.mock.timers.tick(1999);
  assert.equal(currentOperationNotice().text, NOTICE_LABEL);
  t.mock.timers.tick(1);
  assert.equal(currentOperationNotice(), null);
});

test('920 文案单点：触发方只传键，文案只在 operation-labels.js', () => {
  const expected = {
    coverPurged: { text: NOTICE_LABEL, type: 'success' },
    coverPurgeFailed: { text: ERROR_LABEL, type: 'error' },
    dpyMarked: { text: 'DPY 标记已提交', type: 'success' },
    dpyMarkFailed: { text: 'DPY 标记提交失败', type: 'error' },
  };
  for (const [key, message] of Object.entries(expected)) {
    assert.deepEqual(operationMessage(key), message, key);
  }
  assert.equal(operationMessage('no-such-key'), null);
  for (const file of ['waterfall/CardContextMenu.vue', 'waterfall/DpyAction.vue', 'shell/OperationNotice.vue']) {
    const text = readWeb(file);
    assert.equal(text.includes(NOTICE_LABEL), false, `${file} 不得内联成功文案`);
    assert.equal(text.includes(ERROR_LABEL), false, `${file} 不得内联失败文案`);
  }
});

test('920 公开面最小化：只读当前提示＋写入口，不泄露原始状态、无死字段', () => {
  assert.deepEqual(Object.keys(notice).sort(), ['currentOperationNotice', 'showOperationNotice']);
  assert.deepEqual(Object.keys(labels), ['operationMessage']);
  const src = readWeb('shell/operation-notice.js');
  assert.match(src, /@state-holder operation-notice write=showOperationNotice read=currentOperationNotice/);
  assert.doesNotMatch(src, /seq\s*:/);
  assert.doesNotMatch(src, /\.seq\b/);

  showOperationNotice('coverPurged');
  assert.deepEqual(currentOperationNotice(), { text: NOTICE_LABEL, type: 'success' });
});

test('920 右键「清理封面缓存」按结果触发成功/失败提示', async () => {
  const shown = [];
  const options = loadSfc('waterfall/CardContextMenu.vue', {
    sourceWorkHref: () => null,
    openSourceWork: () => {},
    dpyAnchorOf: () => null,
    purgeArtistCover: async () => true,
    showOperationNotice: (key) => shown.push(key),
  });
  const closed = [];
  const ctx = { card: { artistId: 7 }, close: () => closed.push('close') };

  await options.methods.purgeArtistCovers.call(ctx);
  assert.deepEqual(shown, ['coverPurged']);
  assert.deepEqual(closed, ['close']);

  // 依赖由闭包注入：失败分支单独装一次组件，避免复用成功桩。
  const failing = loadSfc('waterfall/CardContextMenu.vue', {
    sourceWorkHref: () => null,
    openSourceWork: () => {},
    dpyAnchorOf: () => null,
    purgeArtistCover: async () => false,
    showOperationNotice: (key) => shown.push(key),
  });
  await failing.methods.purgeArtistCovers.call(ctx);
  assert.deepEqual(shown, ['coverPurged', 'coverPurgeFailed']);
});

test('920 DPY 标记提交按结果触发成功/失败提示', async () => {
  const mount = (markDpy) => {
    const shown = [];
    const options = loadSfc('waterfall/DpyAction.vue', {
      DpyConfirmDialog: { name: 'DpyConfirmDialog', render: (h) => h('div') },
      markDpy,
      showOperationNotice: (key) => shown.push(key),
    });
    return { shown, options };
  };

  const ok = mount(async () => ({ results: [], computationId: 2 }));
  const okCtx = { anchor: { anchorWorkId: 1 }, results: [], retryOf: null };
  await ok.options.methods.confirm.call(okCtx);
  assert.deepEqual(ok.shown, ['dpyMarked']);
  assert.equal(okCtx.retryOf, 2);

  const failed = mount(async () => ({
    results: [{ artistId: 1, platform: 'P', status: 'failed', failedAccountUids: ['18026'] }],
    computationId: 3,
  }));
  const failedCtx = { anchor: { anchorWorkId: 1 }, results: [], retryOf: null };
  await failed.options.methods.confirm.call(failedCtx);
  assert.deepEqual(failed.shown, ['dpyMarkFailed']);
  assert.equal(failedCtx.retryOf, 3);

  const partial = mount(async () => ({
    results: [
      { artistId: 1, platform: 'P', status: 'completed', failedAccountUids: [] },
      { artistId: 2, platform: 'P', status: 'failed', failedAccountUids: ['18026'] },
    ],
    computationId: 4,
  }));
  await partial.options.methods.confirm.call({ anchor: { anchorWorkId: 1 }, results: [], retryOf: null });
  assert.deepEqual(partial.shown, ['dpyMarked'], '有完成项时仍报成功');

  const throwing = mount(async () => {
    throw new Error('boom');
  });
  await throwing.options.methods.confirm.call({ anchor: { anchorWorkId: 1 }, results: [], retryOf: null });
  assert.deepEqual(throwing.shown, ['dpyMarkFailed']);
});

test('920 与 NewArtistToasts 隔离：不同组件、不同挂载点、不同状态', () => {
  const app = readWeb('App.vue');
  const results = readWeb('dashboard/ResultsPage.vue');
  const notice = readWeb('shell/OperationNotice.vue');
  const toasts = readWeb('dashboard/NewArtistToasts.vue');
  assert.match(app, /<OperationNotice \/>/);
  assert.match(app, /import OperationNotice from '\.\/shell\/OperationNotice\.vue'/);
  assert.match(results, /<NewArtistToasts :toasts="toasts"/);
  assert.doesNotMatch(notice, /import .*NewArtistToasts/);
  assert.doesNotMatch(toasts, /operation-notice|OperationNotice/);
  // 提示条挂在 v-main 之外（全局覆盖层），不占结果页内容槽。
  assert.ok(app.indexOf('<OperationNotice />') > app.indexOf('</v-main>'));
});
