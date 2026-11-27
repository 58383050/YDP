import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityAdmission } from '../../../src/server/similarity/admission.js';

function admissionOf(ensure) {
  return createSimilarityAdmission({
    executor: { ensure },
    admittedPagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }, { workId: 2, pageKey: null, postedAt: 200 }],
    artistOf: () => 7,
    coverOf: () => {},
  });
}

// GM-300：准入接缝把「必要对是否全部落账」如实返回；一条都没跑成不得谎报成功。
test('683 准入接缝的 ok 反映真实执行结果：executor 抛错即 false', async () => {
  const admission = admissionOf(async () => {
    const err = new Error('cover_pending');
    err.code = 'cover_pending';
    throw err;
  });
  assert.deepEqual(await admission.similarity({ workId: 1 }), { ok: false });
});

test('683 准入接缝：全部落账才 ok=true', async () => {
  let calls = 0;
  const admission = admissionOf(async () => { calls += 1; });
  assert.deepEqual(await admission.similarity({ workId: 1 }), { ok: true });
  assert.equal(calls, 1); // 必要对＝ref 页(1) × 已准入全集(2) 去掉自身页
});
