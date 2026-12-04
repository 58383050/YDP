import test from 'node:test';
import assert from 'node:assert/strict';
import { createNameOrder } from '../../../src/server/artist-panel/name-order.js';
import { buildEntries } from '../../../src/web/artist-panel/panel-model.js';

test('654 文件名自然排序：数字、英文、假名、拼音', async () => {
  const expected = [
    '4_ink', '26_雪', '29_A', '46_coffee', 'alpha2', 'Alpha10', null, 'Zulu',
    'あお', 'カナ', '阿兰', '冰芒', '张三',
  ];
  const rows = [...expected].reverse().map((name, artistId) => ({
    artistId, name, folderModifiedAt: 10,
  }));
  const order = createNameOrder();
  const [ranks, concurrentRanks] = await Promise.all([order(rows), order(rows)]);
  assert.deepEqual(concurrentRanks, ranks);
  const ranked = rows.map((row, index) => ({ ...row, nameRank: ranks[index] }));
  for (const sort of ['name', 'date']) {
    assert.deepEqual(buildEntries(ranked, [], 'search', sort).map(({ name }) => name), expected);
  }
});
