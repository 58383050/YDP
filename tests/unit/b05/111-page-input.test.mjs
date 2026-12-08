// 111（G-CAND-118）：保留可输入页码与合法跳页；页码只改变当前筛选视图的定位，
// 不改筛选、不清空已发布内容，空/非法输入不发起请求。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDraft } from '../../../src/web/shell/page-input-model.js';
import { createPageNavigator } from '../../../src/web/waterfall/page-navigation.js';
import { getWaterfallUi, setWaterfallView } from '../../../src/web/shell/store.js';
import { resolveTargetPage } from '../../../src/server/waterfall/paging.js';

function reset({ version = 1, page = 1, pageCount = 3, seekRequest = null } = {}) {
  setWaterfallView({ viewId: 'view-a', version, page, pageCount, pageSize: 40 });
  getWaterfallUi().seekRequest = seekRequest;
}

function harness({ respond, isEmpty = false } = {}) {
  const seen = { applied: [], notices: [], errors: [], scrolls: 0, pending: null, requests: [] };
  const nav = createPageNavigator({
    view: () => getWaterfallUi(),
    pendingOf: () => seen.pending,
    setPending: (value) => { seen.pending = value; },
    isEmptyView: () => isEmpty,
    applyView: (payload, opts) => { seen.applied.push({ payload, opts }); return true; },
    setNotice: (text) => seen.notices.push(text),
    setError: (text) => seen.errors.push(text),
    scrollTop: () => { seen.scrolls += 1; },
    viewTokenOf: () => 0,
    fetchPage: (qs) => {
      seen.requests.push(qs);
      return respond(qs, seen);
    },
  });
  return { seen, nav };
}

test('111 页码草稿：空串不可提交、非 ASCII 数字非法、超安全整数映射到服务端末页', () => {
  assert.deepEqual(parseDraft(''), { kind: 'empty' });
  assert.deepEqual(parseDraft('0'), { kind: 'invalid' });
  assert.deepEqual(parseDraft('12a'), { kind: 'invalid' });
  assert.deepEqual(parseDraft('１２'), { kind: 'invalid' });
  assert.deepEqual(parseDraft('2'), { kind: 'valid', page: 2 });
  assert.deepEqual(parseDraft('99999999999999999999'), { kind: 'overflow' });
  assert.equal(resolveTargetPage(Number.MAX_SAFE_INTEGER, { pageCount: 3, pageCountConfirmed: true }).page, 3);
  assert.deepEqual(
    resolveTargetPage(Number.MAX_SAFE_INTEGER, { pageCount: 3, pageCountConfirmed: false }),
    { page: null, reason: 'last_page_unconfirmed' },
  );
});

test('111 合法页码原子提交当前意图：只取一次、整页替换并回顶，不改筛选字段', async () => {
  reset({ version: 2, seekRequest: { seq: 7, version: 2, target: 2 } });
  const before = { ...getWaterfallUi() };
  const { seen, nav } = harness({
    respond: () => Promise.resolve({ viewId: 'view-a', version: 2, page: 2, pageCount: 3, items: [41] }),
  });
  await nav.consumeSeek();
  assert.equal(seen.requests.length, 1);
  assert.equal(seen.applied.length, 1);
  assert.equal(seen.applied[0].opts, undefined, '跳页整页替换，不走 append');
  assert.equal(seen.scrolls, 1, '跳页成功回顶');
  assert.equal(getWaterfallUi().seekRequest, null);
  assert.equal(getWaterfallUi().viewId, before.viewId);
  assert.equal(getWaterfallUi().version, before.version);
  assert.equal(getWaterfallUi().pageCount, before.pageCount);
});

test('111 迟到响应：视图版本已换则整次跳页取消，不清空已提交画面', async () => {
  reset({ version: 3, seekRequest: { seq: 9, version: 3, target: 2 } });
  const { seen, nav } = harness({
    respond: () => {
      setWaterfallView({ viewId: 'view-a', version: 4, page: 1, pageCount: 3, pageSize: 40 });
      return { viewId: 'view-a', version: 3, page: 2, pageCount: 3, items: [99] };
    },
  });
  await nav.consumeSeek();
  assert.equal(seen.applied.length, 0);
  assert.deepEqual(seen.notices, ['视图已更新，本次跳转已取消']);
  assert.equal(getWaterfallUi().seekRequest, null);
  assert.equal(seen.scrolls, 0);
});

test('111 空结果视图跳页：不发请求、如实提示、清掉意图', async () => {
  reset({ seekRequest: { seq: 5, version: 1, target: 2 } });
  const { seen, nav } = harness({
    isEmpty: true,
    respond: () => { throw new Error('空视图不得发取页请求'); },
  });
  await nav.consumeSeek();
  assert.equal(seen.requests.length, 0);
  assert.deepEqual(seen.notices, ['当前筛选无结果，无可跳转页']);
  assert.equal(getWaterfallUi().seekRequest, null);
});
