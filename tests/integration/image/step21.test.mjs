import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { metricsOfPair, metricsOfBatch } from '../../../src/server/similarity/comparator.js';
import { computeFingerprint } from '../../../src/server/image/raster.js';
import { jxlEncoderAvailable, makeRealJxl } from './_jxl-fixture.js';

function fixture(width, height, format, channels = 3) {
  const pixels = Buffer.alloc(width * height * channels);
  for (let i = 0; i < pixels.length; i++) pixels[i] = (i * 37 ^ i >> 7 ^ i >> 3) & 255;
  return sharp(pixels, { raw: { width, height, channels } }).toFormat(format).toBuffer();
}

// GM-085 reference fingerprints captured before migration, including the pHash tie rule.
const samples = [
  [[357, 229, 'jpeg'], 'a648aecdb1ea8578e96013e3d4fe27a7326eafb98f25ff038f79310fbf1bfafc'],
  [[97, 183, 'png'], '8df2bee409cb047d98b2d0e1e4ecf6def42f04c48d7903c5fc53d6f14fd2efa6'],
  [[575, 431, 'webp'], 'cb343ac8ea464508108dfdf0aa376b96ff7efb972c724f3124dbf67cca92e336'],
  [[37, 19, 'png', 4], '469865655087050dd010e847c26abef833c6f70bcd0e000c8b4ab183c81564b1'],
  [[95, 71, 'avif'], '1d9df63dbdcd081d960bdd5e836a2c92e7088de5add407594e988568fb449d68'],
  [[13, 13, 'png'], '429af0ea3bbbd5330acf7db65e8276753a022ffb9d71c51ffcda666e507a8d4d'],
];

test('681 single-image fingerprint bytes and variance match the reference corpus', async () => {
  for (const [spec, digest] of samples) {
    const { data, mean, variance } = await computeFingerprint(await fixture(...spec));
    assert.equal(createHash('sha256').update(data).digest('hex'), digest, spec.join('/'));
    if (spec === samples[0][0]) {
      assert.equal(mean, 127.5673828125);
      assert.equal(variance, 36.93686580657959);
    }
  }
});

test('681 mixed batch matches direct comparison and rejects broken input', async () => {
  const [a, b, c] = await Promise.all(samples.slice(0, 3).map(([spec]) => fixture(...spec)));
  const pairs = [[a, b], [c, a], [b, b]];
  const result = await metricsOfBatch(pairs);
  assert.deepEqual(result[0].direct, {
    phashDistance: 28, dhashRate: 0.55078125,
    correlation: 0.01855571679304209, colorDifference: 0.016339869281045753,
  });
  assert.deepEqual(result, await Promise.all(pairs.map(pair => metricsOfPair(...pair))));
  assert.equal(result[2].direct.dhashRate, 0);
  await assert.rejects(metricsOfPair(a, b.subarray(0, 40)));
});

test('80 static JXL retains its decoded dimensions and self match', async t => {
  const command = process.env.R275_JXL_DECODER || 'ffmpeg';
  if (!jxlEncoderAvailable(command)) return t.skip('JXL encoder unavailable');
  const input = await makeRealJxl(t, 96, 64, 5, command);
  const { fetchCover } = createCoverFetcher({ readBytes: async () => input });
  const cover = await fetchCover({ relPath: 'fixture.jxl' });
  const meta = await sharp(cover.bytes).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height], ['webp', 96, 64]);
  assert.equal((await metricsOfPair(input, input)).direct.phashDistance, 0);
});

test('695 motion is excluded and truncated pixels cannot poison later reads', async () => {
  const still = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64');
  const gif = Buffer.concat([still.subarray(0, -1), still.subarray(19)]);
  assert.equal((await sharp(gif).metadata()).pages, 2);
  assert.equal((await metricsOfPair(still, still)).direct.dhashRate, 0);
  const { fetchCover } = createCoverFetcher({ readBytes: async () => gif });
  assert.deepEqual(await fetchCover({ relPath: 'motion.gif' }),
    { ok: false, reason: 'animatable_excluded', retryable: false });
  await assert.rejects(computeFingerprint(gif), { code: 'animatable_excluded' });
  const jpg = await fixture(357, 229, 'jpeg');
  await assert.rejects(computeFingerprint(jpg.subarray(0, jpg.length >> 1)));
  assert.equal(createHash('sha256').update((await computeFingerprint(jpg)).data).digest('hex'), samples[0][1]);
});

test('681 concurrent offset views keep independent fingerprints across formats', async () => {
  const inputs = await Promise.all(samples.slice(0, 3).map(([spec]) => fixture(...spec)));
  const views = inputs.map(bytes => Buffer.concat([Buffer.alloc(7), bytes]).subarray(7));
  await Promise.all(Array.from({ length: 12 }, async (_, n) => {
    const i = n % views.length;
    const { data } = await computeFingerprint(views[i]);
    assert.equal(createHash('sha256').update(data).digest('hex'), samples[i][1]);
  }));
});

test('77/80/742 local WebP covers preserve orientation, alpha, quality 82 and inside bounds', async () => {
  const oriented = await sharp(await fixture(983, 531, 'jpeg')).withExif({ IFD0: { Orientation: '6' } }).toBuffer();
  for (const input of [oriented, await fixture(1201, 799, 'jpeg'), await fixture(961, 539, 'webp'),
    await fixture(427, 823, 'png'), await fixture(25, 11, 'png', 4), await fixture(63, 41, 'avif')]) {
    const { fetchCover } = createCoverFetcher({ readBytes: async () => input });
    for (const [variant, edge] of [['sample', 800], ['thumb', 320]]) {
      const actual = await fetchCover({ relPath: 'fixture' }, null, null, null, variant);
      const expected = await sharp(input).rotate().resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 }).toBuffer();
      assert.equal(actual.contentType, 'image/webp');
      assert.ok(actual.bytes.equals(expected), variant + '/' + (await sharp(input).metadata()).format);
    }
  }
});
