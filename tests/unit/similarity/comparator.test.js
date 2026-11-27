import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { CONSTANTS, decideDirect, decideAligned, comparePair, metricsOfPair } from '../../../src/server/similarity/comparator.js';

test('681 常量一致：CONSTANTS 与常量 JSON 逐键相等', () => {
  const expected = JSON.parse(fs.readFileSync('artifacts/B05/m5/legacy-similarity-constants.json', 'utf8'));
  assert.deepEqual(CONSTANTS, expected);
});

test('681 逐门边界：direct 与 aligned 阈值内/外各一例', () => {
  const base = {
    varianceMin: 150,
    direct: { phashDistance: 5, dhashRate: 0.1, correlation: 0.95, colorDifference: 0.05 },
    aligned: { eligible: true, correlation: 0.97, edgeDifference: 0.1, colorDifference: 0.05, source: 'a', window: [0, 0, 32, 32] },
  };
  assert.equal(decideDirect(base).hit, true);
  assert.equal(decideDirect(base).metrics.algorithm, 'preview-phash-structure-v1');
  assert.equal(decideDirect({ ...base, direct: { ...base.direct, phashDistance: 11 } }).hit, false);
  assert.equal(decideAligned(base).hit, true);
  assert.deepEqual(decideAligned(base).alignment, { source: 'a', window: [0, 0, 32, 32], coverage: 1 });
  assert.equal(decideAligned({ ...base, aligned: { ...base.aligned, correlation: 0.964 } }).hit, false);
  assert.equal(comparePair(base), 'match');
  assert.equal(comparePair({ ...base, direct: { ...base.direct, correlation: 0.5 }, aligned: { ...base.aligned, correlation: 0.5 } }), 'no_match');
});

test('681 度量确定：同 PNG 两次调用逐字段相等', async () => {
  const png = await (async () => {
    const sharp = (await import('sharp')).default;
    return sharp({ create: { width: 32, height: 32, channels: 3, background: { r: 10, g: 20, b: 30 } } }).png().toBuffer();
  })();
  const a = await metricsOfPair(png, png);
  const b = await metricsOfPair(png, png);
  assert.deepEqual(a, b);
});

test('681 跨画师负向：不在候选集合内的页不入比较', () => {
  assert.equal(comparePair({
    varianceMin: 0,
    direct: { phashDistance: 0, dhashRate: 0, correlation: 1, colorDifference: 0 },
    aligned: { eligible: false, correlation: 0, edgeDifference: 1, colorDifference: 1, source: null, window: null },
  }), 'no_match');
});
