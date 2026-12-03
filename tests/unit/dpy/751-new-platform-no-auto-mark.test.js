import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBoundary } from '../../../src/server/waterfall/filter.js';

// GM-013：新绑定平台的历史作品不自动替用户标记已看——无 marker 的平台一律按未看保留；
// 已看只由该平台自己的 DPY 标记点及其人工更新决定，不由他平台既有 marker 推断，也不写 marker。
test('751 新绑定平台无 marker：历史作品全部保留，且不自动产生标记', () => {
  const markers = new Map([['7|Y', { boundaryWorkId: 9 }]]);
  const cards = [
    { workId: 1, artistId: 7, sources: [{ source: 'P' }] },
    { workId: 2, artistId: 7, sources: [{ source: 'P' }] },
  ];
  const posted = { 1: 100, 2: 200, 9: 200 };
  const kept = applyBoundary(cards, {
    markerOf: (artistId, platform) => markers.get(`${artistId}|${platform}`) ?? null,
    postedAtOfSource: ({ workId }) => posted[workId] ?? null,
    recoveryOf: () => false,
  });
  assert.deepEqual(kept.map((card) => card.workId), [1, 2], '新平台无 marker 时不得隐藏任何历史作品');
  assert.deepEqual([...markers.keys()], ['7|Y'], '读视图不得写入任何 marker');
});

// 对照：同一平台已有 marker 时按边界隐藏已看——证明上一条不是恒真。
test('751 对照：同平台 marker 生效时早于边界的作品被隐藏', () => {
  const cards = [
    { workId: 1, artistId: 7, sources: [{ source: 'P' }] },
    { workId: 2, artistId: 7, sources: [{ source: 'P' }] },
  ];
  const posted = { 1: 100, 2: 200 };
  const kept = applyBoundary(cards, {
    markerOf: () => ({ boundaryWorkId: 2 }),
    postedAtOfSource: ({ workId }) => posted[workId] ?? null,
    recoveryOf: () => false,
  });
  assert.deepEqual(kept.map((card) => card.workId), [2], '早于边界且非补回的作品隐藏，边界本身保留');
});
