import test from 'node:test';
import assert from 'node:assert/strict';
import { planPairs } from '../../../src/server/similarity/pairing.js';

test('685 跨轮复用：已完成的页对进入 reused 且不再排入 pending', () => {
  const plan = planPairs({
    cards: [
      { workId: 1, pageKey: 'p0', qualifiedNew: 1 },
      { workId: 2, pageKey: 'p0', qualifiedNew: 0 },
    ],
    previousFacts: [{
      workId: 1, pageKey: 'p0', peerWorkId: 2, peerPageKey: 'p0',
      pairResult: 'match', pairState: 'completed', pairOrigin: 'new',
    }],
  });
  assert.deepEqual(plan.pending, []);
  assert.equal(plan.reused.length, 1);
  assert.equal(plan.reused[0].pairResult, 'match');
});

// GM-302「新图须与每张旧图逐一配对」：已完成对只免掉它自己，不得连带免掉同组的其他旧图。
test('685 新图 × 多旧图：已完成的 1↔2 不吞掉未完成的 1↔3', () => {
  const plan = planPairs({
    cards: [
      { workId: 1, pageKey: 'p0', qualifiedNew: 1 },
      { workId: 2, pageKey: 'p0', qualifiedNew: 0 },
      { workId: 3, pageKey: 'p0', qualifiedNew: 0 },
    ],
    previousFacts: [{
      workId: 1, pageKey: 'p0', peerWorkId: 2, peerPageKey: 'p0',
      pairResult: 'match', pairState: 'completed', pairOrigin: 'new',
    }],
  });
  const pendingKeys = plan.pending.map((pair) => `${pair.workId}|${pair.pageKey}~${pair.peerWorkId}|${pair.peerPageKey}`);
  assert.deepEqual(pendingKeys, ['1|p0~3|p0']);
  assert.equal(plan.reused.length, 1);
});
