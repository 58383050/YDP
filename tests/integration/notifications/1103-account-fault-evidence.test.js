import test from 'node:test';
import assert from 'node:assert/strict';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { parseHash, openTarget } from '../../../src/web/shell/routes.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { bumpNotificationsRevision, getNotificationsUi, onReviewChanged } from '../../../src/web/shell/store.js';
import { loadSfc, renderSfc, byTestId, textOf, componentsOf } from '../../unit/web/_notification-sfc.js';
import {
  startNotificationServer, insertArtist, insertAccount, insertFault, resolveFault, getNotifications,
} from './_blackbox.js';

const AccountFaultDetail = loadSfc('review/AccountFaultDetail.vue');
const detailOf = (vm) => {
  const [component] = componentsOf(vm._render(), 'AccountFaultDetail');
  return renderSfc(AccountFaultDetail, component.componentOptions.propsData).tree;
};

test('B08-1103 可信账号404归并进入F13，行内和通知共享标识读取同一原证据', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const artistId = insertArtist(db);
  const accountId = insertAccount(db, { artistId, platform: 'Y', accountUid: 'y77' });

  insertFault(db, accountId, { at: 1, trusted: false });
  assert.deepEqual((await getNotifications(srv)).cards, []);
  const issue = insertFault(db, accountId, { at: 2, trusted: true });
  assert.equal(issue, insertFault(db, accountId, { at: 3, trusted: true }));

  const cards = (await getNotifications(srv)).cards;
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
      const res = await srv.request('GET', url);
      return { ok: res.ok, json: async () => res.body };
    },
  });
  const { vm } = renderSfc({ ...options, watch: {} }, { route });
  await vm.reload();
  assert.equal(vm.notFound, null);
  const detail = detailOf(vm);
  assert.match(textOf(detail), /y77/);
  assert.match(textOf(detail), /可信主页 404/);
  assert.deepEqual(vm.accountFault.events.map(({ eventType, at }) => [eventType, at]), [['404', 2], ['404', 3]]);

  resolveFault(db, accountId, 'homepage_404', 4);
  assert.deepEqual((await getNotifications(srv)).cards, []);
  await vm.reload();
  assert.equal(vm.accountFault.state, 'resolved');
  assert.equal(vm.accountFault.events.at(-1).eventType, 'resolved');
});

test('B08-1103 行内处置的 panel-changed 自动更新工作台，工作台按钮提交同一账号动作', { timeout: 15000 }, async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const sse = await srv.openSse('/api/artist-panel/stream');
  const artistId = insertArtist(db);
  const accountId = insertAccount(db, { artistId, platform: 'Y', accountUid: 'y88' });
  const issue = insertFault(db, accountId, { at: 2, trusted: true });
  const route = parseHash(openTarget('review', issue));
  const actionUrl = '/api/accounts/' + accountId + '/action';
  const handles = createStreamHandlers({ refresh() {}, bumpNotificationsRevision });
  const options = loadSfc('review/ReviewWorkbench.vue', {
    getReviewFilter: () => ({}), onReviewChanged, getNotificationsUi,
    ReviewItem: {}, AccountFaultDetail,
    fetch: async (url, init) => {
      if (init?.method === 'POST') {
        assert.equal(url, actionUrl);
        const res = await srv.request('POST', url, JSON.parse(init.body));
        return { ok: res.ok, json: () => res.body };
      }
      const res = await srv.request('GET', url);
      return { ok: res.ok, json: () => res.body };
    },
  });
  const { vm } = renderSfc(options, { route });
  t.after(() => vm.$destroy());
  const waitForState = (state) => new Promise((resolve) => {
    const unwatch = vm.$watch(() => vm.accountFault?.state, (value) => {
      if (value === state) { unwatch(); resolve(); }
    }, { immediate: false });
  });

  await waitForState('open');
  assert.equal(byTestId(vm._render(), 'review-fault-normal').length, 1);
  assert.equal(byTestId(vm._render(), 'review-fault-disable').length, 1);

  const update1 = waitForState('resolved');
  const act1 = await srv.request('POST', actionUrl, { action: 'normal' });
  assert.equal(act1.body.applied, true);
  const ev1 = await sse.waitEvent((e) => e.event === 'panel-changed' && e.data?.accountId === accountId && e.data?.change === 'normal', 5000);
  handles['panel-changed']({ data: ev1.raw });
  await update1;
  assert.match(textOf(detailOf(vm)), /已解决/);
  assert.equal(byTestId(vm._render(), 'review-fault-normal').length, 0);

  assert.equal(insertFault(db, accountId, { at: 3, trusted: true }), issue);
  const update2 = waitForState('open');
  handles['panel-changed']({ data: JSON.stringify({ kind: 'account-health', accountId }) });
  await update2;
  const button = byTestId(vm._render(), 'review-fault-normal')[0];
  await button.data.on.click();
  await sse.waitEvent((e) => e.event === 'panel-changed' && e.data?.accountId === accountId && e.data?.change === 'normal', 5000);
  assert.equal(vm.accountFault.state, 'resolved');
  const check = db.prepare("SELECT state FROM account_check WHERE account_id = ? AND kind = 'homepage_probe'").get(accountId);
  assert.equal(check.state, 'normal');
  assert.equal((await getNotifications(srv)).cards.length, 0);
  sse.close();
});
