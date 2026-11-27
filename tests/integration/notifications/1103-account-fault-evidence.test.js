import test from 'node:test';
import assert from 'node:assert/strict';
import { notificationEnv } from './_fixture.js';
import { recordTrusted404, resolveIssue, HOMEPAGE_FAULT_KIND } from '../../../src/server/account-health/faults.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { parseHash, openTarget } from '../../../src/web/shell/routes.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { bumpNotificationsRevision, getNotificationsUi, onReviewChanged } from '../../../src/web/shell/store.js';
import { loadSfc, renderSfc, byTestId, textOf, componentsOf } from '../../unit/web/_notification-sfc.js';

const AccountFaultDetail = loadSfc('review/AccountFaultDetail.vue');
const detailOf = (vm) => {
  const [component] = componentsOf(vm._render(), 'AccountFaultDetail');
  return renderSfc(AccountFaultDetail, component.componentOptions.propsData).tree;
};

test('B08-1103 可信账号404归并进入F13，行内和通知共享标识读取同一原证据', async (t) => {
  const { repo, health, get } = await notificationEnv(t).boot();
  const artistId = registerArtist(repo);
  const { account } = writeBinding(repo, { artistId, platform: 'Y', accountUid: 'y77' });
  const record = (at, trusted) => {
    const prev = health.repo.getFaultState();
    const result = recordTrusted404(prev, { accountId: account.id, kind: HOMEPAGE_FAULT_KIND, at, trusted });
    health.repo.putFaultState(prev, result.state);
    return result.issue;
  };
  record(1, false);
  assert.deepEqual((await get('/api/notifications')).cards, []);
  const issue = record(2, true);
  assert.equal(issue, record(3, true));
  const cards = (await get('/api/notifications')).cards;
  assert.equal(cards.length, 1);
  assert.deepEqual([cards[0].count, cards[0].lastAt], [2, 3]);
  const { hash } = entryActionOf(cards[0]);
  assert.equal(hash, openTarget('review', issue));
  const route = parseHash(hash);
  assert.equal(route.issue, issue);
  const options = loadSfc('review/ReviewWorkbench.vue', {
    getReviewFilter: () => ({}),
    getNotificationsUi,
    ReviewItem: {}, AccountFaultDetail,
    fetch: async (url) => {
      const body = await get(url);
      return { ok: !body.error, json: async () => body };
    },
  });
  const { vm } = renderSfc({ ...options, watch: {} }, { route });
  await vm.reload();
  assert.equal(vm.notFound, null);
  const detail = detailOf(vm);
  assert.match(textOf(detail), /y77/);
  assert.match(textOf(detail), /可信主页 404/);
  assert.deepEqual(vm.accountFault.events.map(({ eventType, at }) => [eventType, at]), [['404', 2], ['404', 3]]);
  const before = health.repo.getFaultState();
  health.repo.putFaultState(before, resolveIssue(before, { issue, at: 4 }));
  assert.deepEqual((await get('/api/notifications')).cards, []);
  await vm.reload();
  assert.equal(vm.accountFault.state, 'resolved');
  assert.equal(vm.accountFault.events.at(-1).eventType, 'resolved');
});

test('B08-1103 行内处置的 panel-changed 自动更新工作台，工作台按钮提交同一账号动作', { timeout: 5000 }, async (t) => {
  const { repo, health, get, post, events } = await notificationEnv(t).boot();
  const artistId = registerArtist(repo);
  const { account } = writeBinding(repo, { artistId, platform: 'Y', accountUid: 'y88' });
  const addFault = (at) => {
    const initial = health.repo.getFaultState();
    const result = recordTrusted404(initial, { accountId: account.id, kind: HOMEPAGE_FAULT_KIND, at, trusted: true });
    health.repo.putFaultState(initial, result.state);
    return result.issue;
  };
  const issue = addFault(2);
  const route = parseHash(openTarget('review', issue));
  const actionUrl = '/api/accounts/' + account.id + '/action';
  const handles = createStreamHandlers({ refresh() {}, bumpNotificationsRevision });
  const propsData = { route };
  const options = loadSfc('review/ReviewWorkbench.vue', {
    getReviewFilter: () => ({}), onReviewChanged, getNotificationsUi,
    ReviewItem: {}, AccountFaultDetail,
    fetch: async (url, init) => {
      if (init?.method === 'POST') {
        assert.equal(url, actionUrl);
        const { status, body } = await post(url, JSON.parse(init.body));
        return { ok: status === 200, json: () => body };
      }
      const body = await get(url);
      return { ok: !body.error, json: () => body };
    },
  });
  const { vm } = renderSfc(options, propsData);
  t.after(() => vm.$destroy());
  const waitForState = (state) => new Promise((resolve) => {
    const unwatch = vm.$watch(() => vm.accountFault?.state, (value) => {
      if (value === state) { unwatch(); resolve(); }
    }, { immediate: false });
  });
  async function dispatchPanelAndWait(state) {
    const event = events.at(-1);
    assert.equal(event.type, 'panel-changed');
    const update = waitForState(state);
    handles[event.type]({ data: JSON.stringify(event.detail) });
    await update;
  }

  await waitForState('open');
  assert.equal(byTestId(vm._render(), 'review-fault-normal').length, 1);
  assert.equal(byTestId(vm._render(), 'review-fault-disable').length, 1);
  assert.equal((await post(actionUrl, { action: 'normal' })).body.applied, true);
  await dispatchPanelAndWait('resolved');
  assert.match(textOf(detailOf(vm)), /已解决/);
  assert.equal(byTestId(vm._render(), 'review-fault-normal').length, 0);

  assert.equal(addFault(3), issue);
  health.publish({ kind: 'account-health', accountId: account.id });
  await dispatchPanelAndWait('open');
  const button = byTestId(vm._render(), 'review-fault-normal')[0];
  await button.data.on.click();
  assert.equal(events.at(-1).detail.change, 'normal');
  assert.equal(vm.accountFault.state, 'resolved');
  assert.equal(health.repo.getRecord(account.id).state, 'normal');
  assert.equal((await get('/api/notifications')).cards.length, 0);
});
