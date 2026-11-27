// B09 整改 r8（seq 525/526）：仓库是域内唯一写者，但公开面只留真实外部消费的方法；
// 只被本模块调用的助手不得占公开面（否则每个使用方都要猜哪些才是契约）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createMiscSearchRepository } from '../../../src/server/misc-search/repository.js';

const INTERNAL = ['transaction', 'batchRow', 'decisionRows', 'requireWritable'];
const CONSUMED = [
  'createBatch', 'getBatch', 'listBatches', 'openBatchForContinue', 'progressOf', 'restorableBatch',
  'requireOpenBatch', 'listImages', 'findImage', 'countByStatus', 'resetForNewContent',
  'saveVerified', 'saveUndecided', 'closeBatch',
];

test('526 公开面：内部助手不暴露，外部消费面齐全', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createMiscSearchRepository(db, {
    clock: () => 1000,
    currentSha256Of: (image) => image.sha256,
  });
  for (const name of INTERNAL) {
    assert.equal(Object.hasOwn(repository, name), false, `${name} 仅本模块使用，不得留在公开面`);
  }
  for (const name of CONSUMED) {
    assert.equal(typeof repository[name], 'function', `${name} 有真实外部消费方`);
  }
});
