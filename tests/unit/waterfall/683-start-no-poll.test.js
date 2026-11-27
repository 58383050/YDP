// B05 M5 整改 r4c（R2-B06 / seq 683 GM-300）：进页不发起相似轮请求——启动只订约；
// 补取与消费只由生产入口（SSE 事件、真实勾选变化）驱动。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function setup() {
  const calls = { round: 0, since: 0 };
  let selectionChanged = null;
  const session = createSimilaritySession({
    fetchRound: async () => {
      calls.round += 1;
      return { roundId: 1, status: 'completed', completedSeq: 1 };
    },
    fetchSince: async () => {
      calls.since += 1;
      return { rounds: [], nextCompletedSeq: 0 };
    },
    storage: { getItem: () => null, setItem: () => {} },
    selectedArtists: () => [7],
    subscribeSelectionChanged: (cb) => {
      selectionChanged = cb;
      return () => {};
    },
  });
  session.subscribeApplied(() => true);
  return { session, calls, selectionChanged: () => selectionChanged };
}

test('683 启动不轮询：进页对已勾选画师也不发相似轮请求', async () => {
  const { session, calls } = setup();
  await session.start();
  assert.deepEqual(calls, { round: 0, since: 0 }, '启动只订约，不得代为补取');
});

test('689 真实勾选变化仍是生产入口：变化后补取一次', async () => {
  const { session, calls, selectionChanged } = setup();
  await session.start();
  await selectionChanged()();
  assert.ok(calls.since >= 1, '真实勾选变化驱动补取，不依赖启动轮询');
});
