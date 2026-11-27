// B05 M5 整改 r4c（R2-B11）：比较器的固定算法参数是不可变的进程共享决策输入。
// 公共导出仍只有一份（CONSTANTS），但任何一层都不得被外部改写——比较器直接读这些属性。
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONSTANTS, decideDirect } from '../../../src/server/similarity/comparator.js';

test('681 固定阈值不可变：CONSTANTS 各层冻结，外部改写抛错且不影响判定', () => {
  assert.equal(Object.isFrozen(CONSTANTS), true, '顶层必须冻结');
  for (const key of ['fingerprint', 'decision', 'direct', 'aligned', 'provenance']) {
    assert.equal(Object.isFrozen(CONSTANTS[key]), true, `${key} 必须冻结`);
  }
  for (const key of ['windowSizes', 'refinements']) {
    assert.equal(Object.isFrozen(CONSTANTS.aligned[key]), true, `aligned.${key} 必须冻结`);
  }
  assert.equal(Object.isFrozen(CONSTANTS.provenance.files), true, 'provenance.files 必须冻结');

  assert.throws(() => { CONSTANTS.direct.maxPhashDistance = 99; }, TypeError);
  assert.throws(() => { CONSTANTS.aligned.windowSizes.push(40); }, TypeError);
  assert.equal(CONSTANTS.direct.maxPhashDistance, 10);
  assert.deepEqual(CONSTANTS.aligned.windowSizes, [28, 30, 32]);

  const metrics = {
    varianceMin: 150,
    direct: { phashDistance: 11, dhashRate: 0.1, correlation: 0.95, colorDifference: 0.05 },
    aligned: { eligible: false, correlation: 0, edgeDifference: 1, colorDifference: 1, source: null, window: null },
  };
  assert.equal(decideDirect(metrics).hit, false, '改写尝试不改变实际阈值');
});
