import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDownloadFilter, downloadFilterOf } from '../../../src/server/waterfall/filter.js';

test('756 无下载谓词时不筛选且返回新数组（不改输入）', () => {
  assert.equal(downloadFilterOf(undefined), null);
  const cards = [{ workId: 'w1', owned: 1, present: 1 }];
  const output = applyDownloadFilter(cards, { strict: null, recoveryOf: () => false });
  assert.deepEqual(output, cards);
  assert.notEqual(output, cards);
});
