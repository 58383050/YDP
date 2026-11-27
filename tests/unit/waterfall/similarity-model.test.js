// B05 M5 单元：前端纯函数（seq 689/1041 游标；752 DPY 锚点）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  similarityCursorKey,
  readSimilarityCursor,
  writeSimilarityCursor,
  isInScope,
} from '../../../src/web/waterfall/similarity-model.js';
import { dpyAnchor } from '../../../src/web/waterfall/dpy-model.js';

test('游标只增不减', () => {
  const map = new Map();
  const storage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  const artistId = 7;
  assert.equal(readSimilarityCursor(storage, artistId), null);
  writeSimilarityCursor(storage, artistId, 5);
  assert.equal(readSimilarityCursor(storage, artistId), 5);
  writeSimilarityCursor(storage, artistId, 3); // 回退不写
  assert.equal(readSimilarityCursor(storage, artistId), 5);
  writeSimilarityCursor(storage, artistId, 8);
  assert.equal(readSimilarityCursor(storage, artistId), 8);
  assert.equal(similarityCursorKey(artistId), 'similarity_cursor_7');
});

test('isInScope：范围判据唯一实现', () => {
  assert.equal(isInScope(7, [7, 9]), true);
  assert.equal(isInScope(9, [7]), false);
  assert.equal(isInScope(7, null), false);
});

test('752 dpyAnchor 提取锚点作品', () => {
  assert.deepEqual(dpyAnchor({ workId: 42 }), { anchorWorkId: 42 });
  assert.equal(dpyAnchor({}), null);
  assert.equal(dpyAnchor({ workId: 0 }), null);
  assert.equal(dpyAnchor(null), null);
});
