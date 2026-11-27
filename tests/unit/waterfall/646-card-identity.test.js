// 646 卡片身份：同作品不同图片页是两张卡（card-identity.js 唯一实现）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardInstanceKey } from '../../../src/web/waterfall/card-identity.js';

test('646 卡片身份：同作品不同图片页是两张卡', () => {
  assert.notEqual(cardInstanceKey({ workId: 1, pageKey: 'p0' }), cardInstanceKey({ workId: 1, pageKey: 'p1' }));
  assert.equal(cardInstanceKey({ workId: 1, pageKey: null }), cardInstanceKey({ workId: 1 }));
  assert.notEqual(cardInstanceKey({ workId: 1 }), cardInstanceKey({ workId: 2 }));
});
