// seq 1057 (G-N13-N16): 重要状态改变复发未读（进度不算）、分组新对象整卡未读（计 1）、
// 人工待办实时递减并原地显示已解决、浮层覆盖不挤压瀑布流。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { applyCards, markVisibleRead, unreadCardCount } from '../../../src/web/shell/notification-model.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { detailOf } from '../../../src/web/shell/notification-text.js';
import { readWeb } from './_notification-sfc.js';

const EMPTY = { units: [] };
const hidden = { visibleKeys: [] };
const dpy = (status) => buildCards({ dpyFailures: [{ artistId: 1, platform: 'P', status }] });
const reviews = (...ids) => buildCards({ reviewOpenItems: ids.map((id) => ({ id })) });
const readAll = (model) => markVisibleRead(model, model.units.map((unit) => unit.key));

test('B08-1057 重要卡状态改变重新变未读；状态未变的刷新不触发', () => {
  const read = readAll(applyCards(EMPTY, dpy('failed'), hidden));
  assert.equal(unreadCardCount(applyCards(read, dpy('failed'), hidden)), 0);
  assert.equal(unreadCardCount(applyCards(read, dpy('partial'), hidden)), 1);
  assert.equal(unreadCardCount(applyCards(read, [], hidden)), 1, '重要事项变为已解决也是状态改变');
});

test('B08-1057 分组有新对象整卡重新未读，未读数量计 1', () => {
  const read = readAll(applyCards(EMPTY, reviews(1, 2), hidden));
  const next = applyCards(read, reviews(1, 2, 3, 4), hidden);
  assert.equal(next.units.length, 1);
  assert.equal(unreadCardCount(next), 1);
});

test('B08-1057 汇总卡（注销账号）有新账号加入时重新未读', () => {
  const archives = (n) => buildCards({ pendingArchives: Array.from({ length: n }, (_, id) => ({ id })) });
  const read = readAll(applyCards(EMPTY, archives(1), hidden));
  assert.equal(unreadCardCount(applyCards(read, archives(2), hidden)), 1);
  assert.equal(unreadCardCount(applyCards(applyCards(read, archives(2), hidden), archives(1), hidden)), 1);
});

test('B08-1057 人工待办逐项确认后实时递减，全部完成原地显示已解决', () => {
  const start = readAll(applyCards(
    EMPTY,
    buildCards({ reviewOpenItems: [{ id: 1 }, { id: 2 }], pendingArchives: [{ id: 9 }] }),
    hidden,
  ));
  const order = start.units.map((unit) => unit.key);
  const one = applyCards(start, buildCards({ reviewOpenItems: [{ id: 2 }], pendingArchives: [{ id: 9 }] }), hidden);
  const pending = (model) => model.units.find((u) => u.key === 'S10-2').entries.filter((e) => !e.solved).length;
  assert.equal(pending(one), 1);
  const none = applyCards(one, buildCards({ pendingArchives: [{ id: 9 }] }), hidden);
  assert.equal(pending(none), 0);
  assert.deepEqual(none.units.map((unit) => unit.key), order);
});

test('B08-1057 后台事实变化经既有单条 SSE 触发通知重取', async () => {
  let bumps = 0;
  let refreshes = 0;
  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent() {}, flush: async () => {} },
    refresh: async () => { refreshes += 1; },
    bumpReviewRevision() {},
    bumpCrawlRevision() {},
    bumpNotificationsRevision: () => { bumps += 1; },
    onDownload() {},
  });
  await handlers['identity-changed']();
  await handlers['notifications-changed']();
  assert.deepEqual([bumps, refreshes], [2, 1]);
  const types = ['panel-changed', 'review-changed', 'crawl-changed', 'download-changed', 'open'];
  for (const type of types) await handlers[type]({ data: '{}' });
  assert.equal(bumps, 2 + types.length);
  assert.equal(refreshes, 2, '账号归档与健康变化同时重取画师面板');
  assert.match(readWeb('main.js'), /bumpNotificationsRevision,/);
});

test('B08-1057 侧栏是浮层：挂在内容区之外，不用 Vuetify 布局占位', () => {
  const app = readWeb('App.vue');
  const main = app.slice(app.indexOf('<v-main>'), app.indexOf('</v-main>'));
  assert.doesNotMatch(main, /NotificationSidebar/);
  assert.match(app, /<NotificationSidebar\b[^>]*\/>/);
  assert.doesNotMatch(readWeb('shell/NotificationSidebar.vue'), /<v-navigation-drawer|\sapp[\s>]/);
});

test('B08-1057 B04 再次失败、C04 等待结束均按可见性更新未读', () => {
  const crawl = (status, events) => buildCards({ crawlFailures: [{ artistId: 1, status, events }] });
  const failure = (ts) => ({ kind: 'failure', ts, detail: { type: 'fetch' } });
  const running = crawl('running', [failure(1)]);
  const retry = crawl('failed_retryable', [failure(1), failure(2)]);
  const waiting = buildCards({ downloadRows: [{ workId: 1, pageIndex: 0, status: 'waiting', error: 'download_connection' }] });
  for (const [before, after] of [[running, retry], [waiting, []], [dpy('failed'), dpy('partial')]]) {
    const model = readAll(applyCards(EMPTY, before, hidden));
    assert.equal(unreadCardCount(applyCards(model, after, hidden)), 1);
    assert.equal(unreadCardCount(applyCards(model, after, { visibleKeys: [before[0].code] })), 0);
  }
  const read = readAll(applyCards(EMPTY, running, hidden));
  const refreshed = crawl('running', [failure(1), failure(2)]).map((card) => ({ ...card, progress: 80 }));
  assert.equal(unreadCardCount(applyCards(read, refreshed, hidden)), 0);
});

test('B08-1057 汇总身份由出料字段决定，稳定键变更不影响未读', () => {
  const [card] = buildCards({ pendingArchives: [{ id: 1 }] });
  assert.equal(card.aggregate, true);
  const entry = { ...card, key: 'archive-batch' };
  assert.equal(detailOf(entry), '待处理 1 项');
  assert.equal(detailOf({ ...entry, aggregate: false, key: 'A03:all', count: 2 }), '2 次');
  const read = readAll(applyCards(EMPTY, [entry], hidden));
  assert.equal(unreadCardCount(applyCards(read, [{ ...entry, count: 2 }], hidden)), 1);
});
