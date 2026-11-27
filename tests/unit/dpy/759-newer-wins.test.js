import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldApplyComputation } from '../../../src/server/dpy/marker.js';

test('759 更新决定可覆盖已结束的旧决定（决定序更大即应用）', () => {
  assert.equal(shouldApplyComputation({ applyingSeq: 4, latestSeq: 3 }), true);
  assert.equal(shouldApplyComputation({ applyingSeq: 2, latestSeq: 3 }), false);
});
