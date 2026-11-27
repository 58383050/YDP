import test from 'node:test';
import assert from 'node:assert/strict';
import { comparePair } from '../../../src/server/similarity/comparator.js';
import vectors from '../../../artifacts/B05/m5/comparator-vectors.json' with { type: 'json' };

test('681-comparator-vectors: 固定向量逐条与期望判定一致', () => {
  for (const vector of vectors.vectors) {
    const metrics = {
      varianceMin: vector.metricsA.varianceMin,
      direct: vector.metricsA,
      aligned: vector.metricsB,
    };
    assert.equal(comparePair(metrics), vector.expectedVerdict, `vector ${vector.id}`);
  }
});
