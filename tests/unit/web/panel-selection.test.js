// B05 M3 侧栏多选纯函数与写入链路单测（seq 85）：可选集合、锚点范围、逐条写既有端点。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  selectableIds,
  rangeIds,
  writeSelection,
} from '../../../src/web/artist-panel/panel-selection.js';

const entries = [
  { type: 'artist', artistId: 11, selected: false },
  { type: 'society', artistId: 99 },
  { type: 'artist', artistId: 12, selected: true },
  { type: 'artist', artistId: 13, selected: false },
];

test('85 可选集合＝当前筛选结果全部画师行（数值 ID，按列表顺序，不含社团行）', () => {
  assert.deepEqual(selectableIds(entries), [11, 12, 13]);
  assert.deepEqual(selectableIds([{ type: 'society', artistId: 1 }]), []);
});

test('85 锚点连选＝闭区间，反向点击同区间；锚点不在集合内退化为只选目标项', () => {
  const ids = selectableIds(entries);
  assert.deepEqual(rangeIds(ids, 11, 13), [11, 12, 13]);
  assert.deepEqual(rangeIds(ids, 13, 11), [11, 12, 13]);
  assert.deepEqual(rangeIds(ids, 12, 12), [12]);
  assert.deepEqual(rangeIds(ids, null, 12), [12], '无锚点不猜测，退化为单项');
  assert.deepEqual(rangeIds(ids, 11, 99), [], '目标不可选时为空集');
});

test('85 写入逐条走既有端点：顺序执行、单项失败不中断、失败项如实回传', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return { ok: !url.endsWith('/12/selection') };
  };
  const result = await writeSelection([11, 12, 13], true);
  assert.equal(calls.length, 3, '逐条请求，不新增批量端点');
  assert.deepEqual(calls.map((c) => c.url), [
    '/api/artists/11/selection',
    '/api/artists/12/selection',
    '/api/artists/13/selection',
  ]);
  assert.deepEqual(calls.map((c) => c.body), [{ selected: true }, { selected: true }, { selected: true }]);
  assert.deepEqual(result, { ok: false, failed: [12] });
});
