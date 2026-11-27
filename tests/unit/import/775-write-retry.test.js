import assert from 'node:assert/strict';
import test from 'node:test';
import { retryImportWrite } from '../../../src/server/import/retry.js';

test('a busy transaction retries; an I/O failure stops immediately', async t => {
  let attempts = 0;
  const busy = Object.assign(new Error('database is locked'), { errcode: 5 });
  assert.equal(await retryImportWrite(() => {
    if (++attempts === 1) throw busy;
    return 'committed';
  }), 'committed');
  assert.equal(attempts, 2);
  const disk = Object.assign(new Error('disk I/O error'), { errcode: 10 });
  await assert.rejects(retryImportWrite(() => { throw disk; }), disk);
});
