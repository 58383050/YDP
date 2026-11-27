// seq 1056 (G-N09-N12): 新卡置顶、旧卡不跳动、同类折叠分组且对象状态独立、
// 仅有处理入口的卡可点击、未读按卡片数；不覆盖重要区固定顺序。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { applyCards, toggleGroup, unreadCardCount } from '../../../src/web/shell/notification-model.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { loadSfc, renderSfc, byTestId } from './_notification-sfc.js';
import { subjectOf, detailOf } from '../../../src/web/shell/notification-text.js';

const EMPTY = { units: [] };
const hidden = { visibleKeys: [] };
const keys = (model) => model.units.map((unit) => unit.key);
const unitOf = (model, key) => model.units.find((unit) => unit.key === key);
const renderUnit = (unit) =>
  renderSfc(loadSfc('shell/NotificationUnit.vue', { subjectOf, detailOf, entryActionOf }), { unit }).tree;

test('B08-1056 新通知排普通区顶部，旧卡状态更新不跳动', () => {
  const first = applyCards(EMPTY, buildCards({ pendingArchives: [{ id: 1 }] }), hidden);
  const second = applyCards(first, buildCards({ pendingArchives: [{ id: 1 }], restorePending: [{ id: 1 }] }), hidden);
  assert.deepEqual(keys(second), ['A06', 'A03']);
  const third = applyCards(
    second,
    buildCards({ pendingArchives: [{ id: 1 }, { id: 2 }], restorePending: [{ id: 1 }] }),
    hidden,
  );
  assert.deepEqual(keys(third), ['A06', 'A03']);
  assert.equal(unitOf(third, 'A03').entries[0].count, 2);
});

test('B08-1056 重要区固定顺序不受到达先后影响，始终在普通区之前', () => {
  const first = applyCards(
    EMPTY,
    buildCards({ bindingCandidates: [{ id: 1 }], dpyFailures: [{ artistId: 1, platform: 'P', status: 'failed' }] }),
    hidden,
  );
  const second = applyCards(
    first,
    buildCards({
      bindingCandidates: [{ id: 1 }],
      dpyFailures: [{ artistId: 1, platform: 'P', status: 'failed' }],
      loginLapses: [{ platform: 'D', at: 1 }],
      restorePending: [{ id: 2 }],
    }),
    hidden,
  );
  assert.deepEqual(keys(second), ['A02', 'A15', 'A06', 'A04']);
});

test('B08-1056 同类多对象折叠为一张卡、默认收起、各对象状态独立、未读按卡片数', () => {
  const cards = (ids) => buildCards({ bindingCandidates: ids.map((id) => ({ id })) });
  const model = applyCards(EMPTY, cards([1, 2, 3]), hidden);
  assert.deepEqual(keys(model), ['A04']);
  assert.equal(unreadCardCount(model), 1);
  assert.equal(unitOf(model, 'A04').open, false);
  assert.equal(byTestId(renderUnit(model.units[0]), 'notification-row').length, 0);

  const opened = toggleGroup(applyCards(model, cards([2, 3]), hidden), 'A04');
  assert.deepEqual(
    unitOf(opened, 'A04').entries.map((e) => [e.key, e.solved]),
    [['A04:1', true], ['A04:2', false], ['A04:3', false]],
  );
  assert.equal(byTestId(renderUnit(opened.units[0]), 'notification-row').length, 3);
  assert.equal(unitOf(toggleGroup(opened, 'A04'), 'A04').open, false);
});

test('B08-1056 无处理入口的卡不可点击；有入口的卡渲染为按钮', () => {
  const model = applyCards(
    EMPTY,
    buildCards({
      pendingArchives: [{ id: 1 }],
      dpyFailures: [{ artistId: 1, platform: 'P', status: 'partial' }],
    }),
    hidden,
  );
  const [dpy, archive] = model.units;
  assert.equal(entryActionOf(dpy.entries[0]), null);
  assert.equal(byTestId(renderUnit(dpy), 'notification-main')[0].tag, 'div');
  assert.equal(byTestId(renderUnit(archive), 'notification-main')[0].tag, 'button');
});
