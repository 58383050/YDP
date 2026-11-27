// seq 1058 (G-N17-N19): 可见区域内的重要更新直接已读、分组标题可见即整组已读、
// 未清理的已解决同对象复发时原卡激活原位更新。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import {
  applyCards, clearSolved, markVisibleRead, unreadCardCount,
} from '../../../src/web/shell/notification-model.js';
import { createVisibilityTracker } from '../../../src/web/shell/notification-visibility.js';

const EMPTY = { units: [] };
const hidden = { visibleKeys: [] };
const dpy = (status) => buildCards({ dpyFailures: [{ artistId: 1, platform: 'P', status }] });
const candidates = (...ids) => buildCards({ bindingCandidates: ids.map((id) => ({ id })) });

test('B08-1058 可见区域内的重要更新直接已读', () => {
  const read = markVisibleRead(applyCards(EMPTY, dpy('failed'), hidden), ['A15']);
  const next = applyCards(read, dpy('partial'), { visibleKeys: ['A15'] });
  assert.equal(next.units[0].entries[0].state, 'partial');
  assert.equal(unreadCardCount(next), 0);
});

test('B08-1058 分组标题可见即整组已读', () => {
  const model = applyCards(EMPTY, candidates(1, 2, 3), hidden);
  assert.equal(unreadCardCount(markVisibleRead(model, ['A04'])), 0);
});

test('B08-1058 未清理的已解决卡同对象复发：原卡原位激活并重新未读', () => {
  const both = () => buildCards({ restorePending: [{ id: 1 }], bindingCandidates: [{ id: 5 }] });
  const start = applyCards(EMPTY, both(), hidden);
  const order = start.units.map((unit) => unit.key);
  const solved = markVisibleRead(applyCards(start, candidates(5), hidden), order);
  assert.equal(solved.units.find((u) => u.key === 'A06').entries[0].solved, true);
  const again = applyCards(solved, both(), hidden);
  assert.deepEqual(again.units.map((unit) => unit.key), order);
  const unit = again.units.find((u) => u.key === 'A06');
  assert.deepEqual([unit.entries.length, unit.entries[0].solved, unit.unread], [1, false, true]);
});

test('B08-1058 清理过的已解决卡再出现按新卡处理', () => {
  const start = applyCards(EMPTY, candidates(5), hidden);
  const cleared = clearSolved(applyCards(start, [], hidden), 'all');
  const again = applyCards(cleared, candidates(5), hidden);
  assert.deepEqual([again.units.length, again.units[0].unread], [1, true]);
});

test('B08-1058 可见键只由交叉观察产出：过半可见才计入，移除与停止即撤销', () => {
  let observer = null;
  class FakeObserver {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.observed = new Set();
      this.disconnected = false;
      observer = this;
    }
    observe(element) { this.observed.add(element); }
    disconnect() { this.disconnected = true; }
  }
  const seen = [];
  const tracker = createVisibilityTracker({ Observer: FakeObserver, onChange: (keys) => seen.push(keys) });
  const a = { dataset: { visibilityKey: 'A04' } };
  const b = { dataset: { visibilityKey: 'A06' } };
  const root = {};
  tracker.observe(root, [a, b]);
  assert.equal(observer.options.root, root);
  observer.callback([
    { target: a, isIntersecting: true, intersectionRatio: 1 },
    { target: b, isIntersecting: true, intersectionRatio: 0.1 },
  ]);
  assert.deepEqual(seen.at(-1), ['A04']);
  tracker.observe(root, [b]);
  assert.deepEqual(seen.at(-1), [], '已从列表移除的卡不再算可见');
  observer.callback([{ target: b, isIntersecting: true, intersectionRatio: 0.9 }]);
  tracker.stop();
  assert.equal(observer.disconnected, true);
  assert.deepEqual(seen.at(-1), []);
});
