import test from 'node:test';
import assert from 'node:assert/strict';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

test('758 resume prioritizes selected targets across computations before arbitration', () => {
  const seen = [];
  createDpyComputation({ identityRepo: { listSelection: () => [3] }, accountBoundaryOf() {}, repository: {
    listRecoverable: () => [1, 2, 3].map(artistId => ({ targets: [{ artistId, status: 'running' }] })),
    arbitrate({ artistId }) { seen.push(artistId); return 'superseded'; }, settleTarget() {},
  } }).resume();
  assert.deepEqual(seen, [3, 1, 2]);
});
