// B05 M5 整改 r4c（R2-B09）：比较器只保留有调用方的公开面。
// `alignedHitOf` 是 `decideAligned` 的同义别名且全仓零调用——删掉，不登记「以后可能」的接缝。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as comparator from '../../../src/server/similarity/comparator.js';

test('681 比较器无无调用公开面：alignedHitOf 已删除', async () => {
  assert.equal(Object.hasOwn(comparator, 'alignedHitOf'), false, '别名层不得保留');
  assert.equal(typeof comparator.decideAligned, 'function', '对齐判定仍由 decideAligned 承载');
  const src = await readFile(new URL('../../../src/server/similarity/comparator.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /alignedHitOf/);
});
