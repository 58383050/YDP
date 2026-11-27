import test from 'node:test';
import assert from 'node:assert/strict';
import { closeAndReload } from '../../../src/web/misc-search/batch-close.js';

// 526：关闭批次后的页面去向。批次行随全部已决行一起删除时（batchKept=false），
// 同一 batchId 必然读不回，页面不得再发 GET，直接回空态。
test('526 关闭全部已决批次后不再发 GET：直接回空态且无错误态', async () => {
  const calls = [];
  let applied = 'unset';
  let error = '';

  try {
    const result = await closeAndReload({
      closeBatch: async (batchId) => {
        calls.push(['close', batchId]);
        return { batchId, removed: 2, remaining: 0, batchKept: false };
      },
      readBatch: async (batchId) => {
        calls.push(['read', batchId]);
        throw new Error('batch_not_found');
      },
      batchId: 9,
      apply: (payload) => { applied = payload; },
    });
    assert.equal(result, null);
  } catch (cause) {
    error = cause.message;
  }

  assert.deepEqual(calls, [['close', 9]], '关闭后不得再读同一批次');
  assert.equal(applied, null, '页面就地回空态');
  assert.equal(error, '', '页面不得进入错误态');
});

test('526 批次保留时才回读：未决项仍在同一批次进度里', async () => {
  const calls = [];
  let applied = null;
  const payload = { batchId: 9, status: 'closed', counts: { failed: 1 } };

  const result = await closeAndReload({
    closeBatch: async (batchId) => {
      calls.push(['close', batchId]);
      return { batchId, removed: 1, remaining: 1, batchKept: true };
    },
    readBatch: async (batchId) => {
      calls.push(['read', batchId]);
      return payload;
    },
    batchId: 9,
    apply: (next) => { applied = next; },
  });

  assert.deepEqual(calls, [['close', 9], ['read', 9]]);
  assert.equal(applied, payload);
  assert.equal(result, payload);
});
