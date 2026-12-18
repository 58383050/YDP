import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { metricsOfPair } from '../../../src/server/similarity/comparator.js';

test('681 identical bytes share in-flight fingerprints and changed bytes recompute', async context => {
  const image = async background => sharp({ create: { width: 40, height: 40, channels: 3, background } }).png().toBuffer();
  const first = await image('navy');
  const other = await image('red');
  const resize = context.mock.method(sharp.prototype, 'resize');
  await Promise.all([metricsOfPair(first, other), metricsOfPair(Buffer.from(first), Buffer.from(other))]);
  assert.equal(resize.mock.callCount(), 6);
  const metrics = await metricsOfPair(first, Buffer.from(first));
  assert.equal(metrics.direct.colorDifference, 0);
  assert.equal(resize.mock.callCount(), 6);
});
