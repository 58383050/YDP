import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { cacheImageComputation } from '../../../src/server/image/content-cache.js';
import { computeFingerprint } from '../../../src/server/image/raster.js';
import { metricsOfPair } from '../../../src/server/similarity/comparator.js';

test('681 identical bytes share in-flight fingerprints and changed bytes recompute', async () => {
  const image = background => sharp({ create: { width: 40, height: 40, channels: 3, background } }).png().toBuffer();
  const first = await image('navy');
  const other = await image('red');
  let calls = 0;
  const read = cacheImageComputation(async bytes => {
    calls++;
    return computeFingerprint(bytes);
  });
  const [a, b] = await Promise.all([read(first), read(Buffer.from(first))]);
  assert.equal(calls, 1);
  assert.deepEqual(a, b);
  const changed = await read(other);
  assert.equal(calls, 2);
  assert.notDeepEqual(changed.data, a.data);
  assert.deepEqual(await read(Buffer.from(first)), a);
  assert.equal(calls, 2);
  assert.equal((await metricsOfPair(first, Buffer.from(first))).direct.colorDifference, 0);
  assert.ok((await metricsOfPair(first, other)).direct.colorDifference > 0);
});
