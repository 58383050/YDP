// B09 整改 r6b（G-CAND-547 第 1、3 段）：恢复与再查分离。
// 恢复只回答「下次打开要不要恢复该批次」；再查只回答「advance 要不要对该图发查询」。
import test from 'node:test';
import assert from 'node:assert/strict';
import { needsRestore, batchNeedsRestore } from '../../../src/server/misc-search/restore-plan.js';
import { planQuery } from '../../../src/server/misc-search/advance-plan.js';

const row = (status, failureReason = null) => ({ status, failureReason, sha256: 'h' });

test('526 恢复判定：no_match／conflict 属 G547 待人工判断，必须恢复', () => {
  assert.equal(needsRestore(row('no_match')), true, '无匹配待人工判断在保留范围内');
  assert.equal(needsRestore(row('conflict')), true, '来源候选冲突在保留范围内');
  assert.equal(batchNeedsRestore([row('no_match'), row('conflict')], (image) => image.sha256), true);
});

test('526 恢复判定：pending 与可重试 failed 恢复，verified 不恢复', () => {
  assert.equal(needsRestore(row('pending')), true);
  assert.equal(needsRestore(row('failed', 'rate_limited')), true);
  assert.equal(needsRestore(row('failed', 'not_connected')), true);
  assert.equal(needsRestore(row('verified')), false, 'G547 第 2 段排除跨会话保留');
  assert.equal(batchNeedsRestore([]), false);
});

test('526 恢复判定：failed(file_missing) 原文未覆盖，不纳入恢复；再查侧只看文件是否可读', () => {
  const missing = row('failed', 'file_missing');
  assert.equal(needsRestore(missing, null), false, '文件仍不在：无活可干，不推断新增保留义务');
  assert.equal(needsRestore(missing, 'h'), true, '文件回来＝已启动但未完成的搜图进度，必须恢复');
  assert.deepEqual(
    planQuery({ image: missing, currentSha256: null }),
    { action: 'missing' },
    '文件仍不在：没有查询活，推进只记一次 missing',
  );
  assert.deepEqual(
    planQuery({ image: missing, currentSha256: 'h' }),
    { action: 'query', reset: false },
    '文件恢复可读后仍补问一次',
  );
});

test('526 两判定不互相冒充：只剩 no_match／conflict 时可恢复但不再查', () => {
  const images = [row('no_match'), row('conflict')];
  assert.equal(batchNeedsRestore(images, (image) => image.sha256), true);
  assert.deepEqual(
    images.map((image) => planQuery({ image, currentSha256: image.sha256 }).action),
    ['skip', 'skip'],
    '内容未变：可恢复给人判断，但不再发查询',
  );
});
