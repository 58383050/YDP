// seq 1047 (G22): 疑似下载错图待审在普通区按真实件数出一张卡；通知只指向集中审核。
import test from 'node:test';
import assert from 'node:assert/strict';
import { zoneOf } from '../../../src/server/notifications/zone-registry.js';
import { buildCards } from '../../../src/server/notifications/cards.js';

test('B08-1047 A06 归普通区；待审事实合成一张按真实件数计数的卡', () => {
  assert.equal(zoneOf('A06'), 'normal');
  const cards = buildCards({ restorePending: [{ id: 1 }, { id: 2 }, { id: 3 }] });
  assert.equal(cards.length, 1);
  assert.equal(cards[0].code, 'A06');
  assert.equal(cards[0].count, 3);
  assert.deepEqual(cards[0].target, { kind: 'restore-pending' });
});

test('B08-1047 提供方未注入时零卡，不造占位事实', () => {
  assert.deepEqual(buildCards({ restorePending: undefined }), []);
});
