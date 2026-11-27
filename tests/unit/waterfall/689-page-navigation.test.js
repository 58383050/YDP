// B05 M5 整改 r4c（R2-B06）：跳页意图与加载更多共用一条执行链——在途槽、版本归属与
// 「仍是当前意图才提交」只判一处；位置语义不在此处（整轮完成回顶见 688 e2e，
// 普通刷新保位见 1068 e2e）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createPageNavigator } from '../../../src/web/waterfall/page-navigation.js';
import { getWaterfallUi, setWaterfallView } from '../../../src/web/shell/store.js';

function reset({ version = 1, page = 1, seekRequest = null } = {}) {
  setWaterfallView({ viewId: 'view-a', version, page, pageCount: 3 });
  getWaterfallUi().seekRequest = seekRequest;
}

function harness({ respond, isEmpty = false, apply = () => true } = {}) {
  const seen = { applied: [], notices: [], errors: [], scrolls: 0, pending: null, requests: [] };
  const nav = createPageNavigator({
    view: () => getWaterfallUi(),
    pendingOf: () => seen.pending,
    setPending: (value) => {
      seen.pending = value;
    },
    isEmptyView: () => isEmpty,
    applyView: (payload, opts) => {
      seen.applied.push({ payload, opts });
      return apply(payload, opts);
    },
    setNotice: (text) => seen.notices.push(text),
    setError: (text) => seen.errors.push(text),
    scrollTop: () => {
      seen.scrolls += 1;
    },
    viewTokenOf: () => 0,
    fetchPage: (qs) => {
      seen.requests.push(qs);
      return respond(qs, seen);
    },
  });
  return { seen, nav };
}

test('689 在途槽单飞：同一时刻只发一次取页，加载更多追加且保位', async () => {
  reset();
  let release;
  let calls = 0;
  const { seen, nav } = harness({
    respond: () => {
      calls += 1;
      return new Promise((resolve) => {
        release = resolve;
      });
    },
  });
  const first = nav.loadMore();
  const second = nav.loadMore();
  assert.equal(calls, 1, '在途槽只允许一次取页');
  release({ version: 1, items: [2], page: 2 });
  await Promise.all([first, second]);
  assert.equal(seen.applied.length, 1);
  assert.deepEqual(seen.applied[0], { payload: { version: 1, items: [2], page: 2 }, opts: { append: true } });
  assert.equal(seen.scrolls, 0, '加载更多保留当前滚动位置');
  assert.equal(seen.pending, null, '结束后清在途槽');
});

test('689 跳页仍是当前意图：提交一次并回顶', async () => {
  reset({ version: 2, seekRequest: { seq: 7, version: 2, target: 2 } });
  const { seen, nav } = harness({ respond: () => Promise.resolve({ version: 2, items: [3], page: 2 }) });
  await nav.consumeSeek();
  assert.equal(seen.applied.length, 1);
  assert.deepEqual(seen.applied[0].payload, { version: 2, items: [3], page: 2 });
  assert.equal(seen.applied[0].opts, undefined, '跳页整页替换（不走 append 分支）');
  assert.equal(seen.scrolls, 1, '跳页成功回顶');
  assert.equal(getWaterfallUi().seekRequest, null, '提交即清意图');
  assert.deepEqual(seen.errors, [''], '成功只清提示，不写失败原因');
});

test('689 跨版本：迟到页响应不提交、不清当前意图以外的东西，并如实提示', async () => {
  reset({ version: 3, seekRequest: { seq: 9, version: 3, target: 2 } });
  const { seen, nav } = harness({
    respond: () => {
      setWaterfallView({ viewId: 'view-a', version: 4, page: 1, pageCount: 3 });
      return { version: 3, items: [9], page: 2 };
    },
  });
  await nav.consumeSeek();
  assert.equal(seen.applied.length, 0, '视图已换代，旧页不得提交');
  assert.deepEqual(seen.notices, ['视图已更新，本次跳转已取消']);
  assert.equal(getWaterfallUi().seekRequest, null, '取消的意图必须清槽');
  assert.equal(seen.scrolls, 0);
});

test('689 空视图跳页：不发请求、如实提示、清槽', async () => {
  reset({ seekRequest: { seq: 5, version: 1, target: 2 } });
  const { seen, nav } = harness({
    isEmpty: true,
    respond: () => {
      throw new Error('空视图不得发取页请求');
    },
  });
  await nav.consumeSeek();
  assert.equal(seen.requests.length, 0);
  assert.deepEqual(seen.notices, ['当前筛选无结果，无可跳转页']);
  assert.equal(getWaterfallUi().seekRequest, null);
});

test('1068 跳页链单处实现：页面只装配 navigator，不再自持一份 runPage/pageQuery', async () => {
  const page = await readFile(new URL('../../../src/web/waterfall/WaterfallPage.vue', import.meta.url), 'utf8');
  assert.match(page, /createPageNavigator\(/, '页面经组合根装配翻页通道');
  assert.doesNotMatch(page, /async runPage\(/, '页面不得保留第二套翻页执行链');
  assert.doesNotMatch(page, /\bpageQuery\(/, '页请求参数只在翻页通道内构造');
});
