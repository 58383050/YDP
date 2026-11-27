import test from 'node:test';
import assert from 'node:assert/strict';
import { badgeState } from '../../../src/web/shell/similarity-badge.js';

test('105 A01 徽标仅计算待办、执行和失败重试，部分发布和残留仍阻止绿底', () => {
  assert.deepEqual(badgeState([]), { count: 0, state: 'empty' });
  assert.deepEqual(badgeState([{ status: 'completed' }]), { count: 0, state: 'green' });
  for (const task of [{ status: 'partial' }, { status: 'completed', residual: true }, { status: 'unknown' }]) {
    assert.deepEqual(badgeState([task]), { count: 0, state: 'red' });
  }
  assert.deepEqual(badgeState([
    { status: 'pending' }, { status: 'running' }, { status: 'failed_retryable' },
    { status: 'running', residual: true }, { status: 'completed' },
  ]), { count: 4, state: 'red' });
});
