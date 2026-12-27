import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityAdmission } from '../../../src/server/similarity/admission.js';

function admissionOf(ensure) {
  return createSimilarityAdmission({
    executor: { ensureBatch: ensure },
    admittedPagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }, { workId: 2, pageKey: null, postedAt: 200 }],
    artistOf: () => 7,
    coverOf: () => {},
  });
}

// GM-300：准入接缝把「必要对是否全部落账」如实返回；一条都没跑成不得谎报成功。
test('683 封面待定返回可续跑的真实作品标识', async () => {
  const admission = admissionOf(async () => {
    const err = new Error('cover_pending');
    err.code = 'cover_pending';
    err.workIds = [2];
    throw err;
  });
  assert.deepEqual(await admission.similarity({ workId: 1 }), { ok: false, pendingWorks: [2] });
});

test('683 准入接缝：全部落账才 ok=true', async () => {
  let calls = 0;
  const admission = admissionOf(async () => { calls += 1; });
  assert.deepEqual(await admission.similarity({ workId: 1 }), { ok: true });
  assert.equal(calls, 1); // 必要对＝ref 页(1) × 已准入全集(2) 去掉自身页
});
