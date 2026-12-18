import test from 'node:test';
import assert from 'node:assert/strict';
import { subtle } from 'node:crypto';
import { cacheImageComputation } from '../../../src/server/image/content-cache.js';

test('681/747 independent computations share digests but detect same-length replacement', async context => {
  const digest = context.mock.method(subtle, 'digest');
  const validate = cacheImageComputation(async bytes => bytes[1]);
  const fingerprint = cacheImageComputation(async bytes => bytes[1] + 1);
  const bytes = Buffer.from([0, 1, 2]);
  assert.deepEqual(await Promise.all([validate(bytes), fingerprint(Buffer.from(bytes))]), [1, 2]);
  assert.equal(digest.mock.callCount(), 1);
  bytes[1] = 3;
  assert.equal(await validate(bytes), 3);
  assert.equal(await fingerprint(bytes), 4);
  assert.equal(digest.mock.callCount(), 2);
});
