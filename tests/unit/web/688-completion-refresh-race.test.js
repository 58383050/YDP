import test from 'node:test';
import assert from 'node:assert/strict';
import { createRefreshChannel } from '../../../src/web/waterfall/refresh-channel.js';
import { createPageNavigator } from '../../../src/web/waterfall/page-navigation.js';
import { getWaterfallUi } from '../../../src/web/shell/store.js';
import { createSnapshotStore } from '../../../src/server/waterfall/snapshot.js';

function harness(version = 1, view = {}, onIdle) {
  const applied = [];
  const calls = [];
  const errors = [];
  Object.assign(view, { viewId: 'document', version, page: 2, strict: null, seekRequest: null });
  const owner = { active: true, token: 0 };
  const channel = createRefreshChannel({
    view: () => view,
    viewTokenOf: () => owner.token,
    isActive: () => owner.active,
    applyView(payload) {
      applied.push(payload);
      Object.assign(view, payload);
      return true;
    },
    clearSeekIntent() {},
    onReady() {},
    setError: (error) => errors.push(error),
    onIdle,
    visibleAnchor: () => view.page === 1 ? 1 : 41,
    fetchRefresh: (body) => new Promise((resolve, reject) => calls.push({ body, resolve, reject })),
  });
  let scrolls = 0;
  const rebuild = () => channel.rebuildFromTop(() => { scrolls += 1; });
  const reply = (index, version, page) => calls[index].resolve({ version, page });
  return { channel, owner, view, applied, calls, errors, rebuild, reply, scrolls: () => scrolls };
}

test('654/672 回顶请求逆序抵达服务端后仍可跳至第 2 页', async () => {
  const { channel, rebuild, calls, view, scrolls } = harness();
  const server = createSnapshotStore();
  const cards = Array.from({ length: 90 }, (_, i) => ({ workId: i + 1 }));
  Object.assign(view, server.freeze(cards, 2));
  const older = rebuild();
  const newer = rebuild();
  const finish = (index) => {
    const { body, resolve } = calls[index];
    resolve(server.freeze(cards, 1, { viewId: body.viewId }));
  };
  finish(1);
  assert.equal(await newer, true);
  finish(0);
  await new Promise(setImmediate);
  if (calls[2]) finish(2);
  await older;
  const page = server.seek({ ...view, page: 2 });
  assert.equal(page.ok, true, page.reason);
  assert.equal(page.page, 2);
  assert.equal(page.items[0].workId, 41);
  assert.equal(scrolls(), 1);
  assert.equal(channel.isPageBlocked(), false);
});

for (const [action, error, queued] of [
  ['consumeSeek', 'stale_view'],
  ['loadMore', 'stale_view'],
  ['consumeSeek', 'HTTP 503'],
  ['loadMore', 'HTTP 503'],
  ['consumeSeek', 'stale_view', true],
]) {
  const scenario = queued ? '对账在途已排队的跳页在断线后自动收尾' : `对账断线后 ${action}`;
  test(`688 ${scenario}，遇到 ${error} 保留冻结画面`, async (t) => {
    const state = getWaterfallUi();
    const previousSeek = state.seekRequest;
    t.after(() => { state.seekRequest = previousSeek; });
    const viewWithSeek = {
      get seekRequest() { return state.seekRequest; },
      set seekRequest(value) { state.seekRequest = value; },
    };
    let navigator;
    let resumedSeek;
    const { channel, rebuild, calls, view, errors } = harness(1, viewWithSeek, () => {
      resumedSeek = navigator?.consumeSeek();
    });
    const server = createSnapshotStore();
    const cards = Array.from({ length: 90 }, (_, i) => ({ workId: i + 1 }));
    Object.assign(view, server.freeze(cards, 2));
    const older = rebuild();
    const newer = rebuild();
    const finish = (index) => calls[index].resolve(server.freeze(cards, 1, { viewId: view.viewId }));
    finish(1);
    await newer;
    finish(0);
    await new Promise(setImmediate);
    assert.equal(view.version, 2);
    assert.equal(view.page, 1);

    const publishedLater = Array.from({ length: 40 }, (_, i) => ({ workId: 91 + i }));
    assert.equal(server.seek({ viewId: view.viewId, version: 3, page: 2 }).items[0].workId, 41);
    let pending = null;
    let pageRequest;
    let scrolls = 0;
    navigator = createPageNavigator({
      view: () => view,
      pendingOf: () => pending,
      setPending: (value) => { pending = value; },
      isPageBlocked: () => channel.isPageBlocked(),
      isEmptyView: () => false,
      viewTokenOf: () => 0,
      fetchPage: async (qs) => {
        pageRequest = { viewId: qs.get('viewId'), version: Number(qs.get('version')), page: Number(qs.get('page')) };
        if (error === 'HTTP 503') throw new Error(error);
        const result = server.seek(pageRequest);
        if (!result.ok) throw new Error(result.reason);
        return result;
      },
      applyView(payload, { append } = {}) {
        const items = append ? [...view.items, ...payload.items] : payload.items;
        Object.assign(view, payload, { items });
        return true;
      },
      setNotice() {},
      setError: (error) => errors.push(error),
      scrollTop() { scrolls += 1; },
    });
    const target = action === 'consumeSeek' && error === 'HTTP 503' ? 3 : 2;
    const intent = { seq: 1, target, version: view.version };
    if (queued) {
      assert.equal(channel.isPageBlocked(), true);
      view.seekRequest = intent;
      await navigator.consumeSeek();
      assert.equal(pageRequest, undefined);
      assert.equal(view.seekRequest, intent);
      assert.equal(pending, null);
    }
    calls[2].reject(new Error('connection reset'));
    await older;
    assert.equal(channel.isPageBlocked(), false);
    if (queued) {
      await resumedSeek;
    } else {
      assert.deepEqual(errors, ['', 'connection reset']);
      if (action === 'consumeSeek') view.seekRequest = intent;
      const paged = navigator[action]();
      if (calls[3]) calls[3].resolve(server.freeze([...publishedLater, ...cards], 2, { viewId: view.viewId }));
      await paged;
    }
    assert.deepEqual({ version: view.version, page: view.page }, { version: 2, page: 1 });
    assert.deepEqual(view.items, cards.slice(0, 40));
    assert.deepEqual(pageRequest, { viewId: view.viewId, version: 2, page: target });
    assert.equal(calls.length, 3);
    assert.equal(view.seekRequest, null);
    assert.deepEqual(errors, ['', 'connection reset', error]);
    assert.equal(pending, null);
    assert.equal(scrolls, 0);
  });
}

for (const topFirst of [false, true]) {
  test(`688 回顶${topFirst ? '先提交' : '待提交'}时，忽略同视图的旧锚并按新视口恢复最新快照`, async () => {
    const { channel, rebuild, reply, calls, applied, scrolls } = harness();
    const keep = channel.refresh();
    const completion = rebuild();
    assert.equal(calls[0].body.anchorWorkId, 41);
    assert.ok(!('anchorWorkId' in calls[1].body));
    if (topFirst) {
      reply(1, 2, 1);
      assert.equal(await completion, true);
      reply(0, 3, 2);
    } else {
      reply(0, 3, 2);
      await Promise.resolve();
      assert.deepEqual(applied, []);
      reply(1, 2, 1);
      assert.equal(await completion, true);
    }
    await new Promise(setImmediate);
    assert.equal(calls[2].body.anchorWorkId, 1);
    reply(2, 4, 1);
    assert.equal(await keep, 'applied');
    assert.deepEqual(applied, [{ version: 2, page: 1 }, { version: 4, page: 1 }]);
    assert.equal(scrolls(), 1);
  });
}

test('688 整轮完成回第 1 页并只滚动一次', async () => {
  const { rebuild, reply, calls, view, scrolls } = harness();
  const completion = rebuild();
  reply(0, 2, 1);
  assert.equal(await completion, true);
  assert.equal(calls.length, 1);
  assert.equal(view.page, 1);
  assert.equal(scrolls(), 1);
});

for (const change of ['destroy', 'scope']) {
  test(`688 回顶在途遇到${change === 'scope' ? '范围切换' : '组件销毁'}，响应不再提交`, async () => {
    const { owner, rebuild, reply, calls, applied, scrolls } = harness();
    const completion = rebuild();
    if (change === 'scope') owner.token += 1;
    else owner.active = false;
    reply(0, 2, 1);
    assert.equal(await completion, false);
    assert.equal(calls.length, 1);
    assert.deepEqual(applied, []);
    assert.equal(scrolls(), 0);
  });
}

test('688 普通保位刷新提交当前作品页，迟到旧版本不重取', async () => {
  const { channel, applied, reply, calls, scrolls } = harness(5);
  const old = channel.refresh();
  const fresh = channel.refresh();
  reply(1, 6, 3);
  assert.equal(await fresh, 'applied');
  reply(0, 5, 2);
  assert.equal(await old, 'superseded');
  assert.deepEqual(applied, [{ version: 6, page: 3 }]);
  assert.equal(calls.length, 2);
  assert.equal(scrolls(), 0);
});
