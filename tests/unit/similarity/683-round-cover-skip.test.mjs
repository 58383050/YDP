import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalPairKey, planPairs } from '../../../src/server/similarity/pairing.js';

test('683 skip only this pass, never reuse a failed pair or skip another page', () => {
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: 'p0' }, { workId: 2, pageKey: 'p1' },
  ];
  const failed = { workId: 2, pageKey: 'p0', peerWorkId: 1, peerPageKey: null,
    pairState: 'failed', reason: 'cover_unavailable' };
  const input = { cards, previousFacts: [failed] };
  const skipped = new Set([canonicalPairKey(failed)]);
  const plan = planPairs({ ...input, skipped });
  assert.deepEqual(plan.reused, []);
  assert.deepEqual(plan.pending.map(pair => pair.peerPageKey), ['p1']);
  assert.equal(planPairs(input).pending.length, 2);
});
