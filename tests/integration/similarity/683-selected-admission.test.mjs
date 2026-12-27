import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityAdmission } from '../../../src/server/similarity/admission.js';

test('683 admission reads prioritize selected artists waiting behind an active scan', async () => {
  const seen = [];
  const admission = createSimilarityAdmission({ artistOf: id => id, listSelection: () => [3],
    admittedPagesOf(id) { seen.push(id); return []; } });
  await Promise.all([1, 2, 3].map(workId => admission.similarity({ workId })));
  assert.deepEqual(seen, [1, 3, 2]);
});
