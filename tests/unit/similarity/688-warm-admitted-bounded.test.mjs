import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSimilarityAdmission, WARM_ADMITTED_CONCURRENCY } from '../../../src/server/similarity/admission.js';
import { createCoverCache, COVER_READ_CONCURRENCY } from '../../../src/server/cover/cache.js';

test('warmAdmitted bounds concurrent coverOf calls instead of firing all pages at once', async () => {
  assert.ok(Number.isInteger(WARM_ADMITTED_CONCURRENCY) && WARM_ADMITTED_CONCURRENCY >= 2 && WARM_ADMITTED_CONCURRENCY <= 16);
  let inFlight = 0;
  let peak = 0;
  let done = 0;
  const total = 200;
  const pages = Array.from({ length: total }, (_, i) => ({ workId: i + 1, pageKey: null }));

  const admission = createSimilarityAdmission({
    executor: { async ensureBatch() {} },
    admittedPagesOf: () => pages,
    artistOf: () => 582,
    coverOf: async () => {
      inFlight++;
      if (inFlight > peak) peak = inFlight;
      await new Promise((resolve) => setTimeout(resolve, 2));
      inFlight--;
      done++;
      return { coverState: 'available' };
    },
    listSelection: () => [],
  });

  await admission.warmAdmitted(582, pages);
  assert.equal(done, total, 'every page should still be warmed');
  assert.ok(peak <= WARM_ADMITTED_CONCURRENCY, `peak concurrency ${peak} exceeded limit ${WARM_ADMITTED_CONCURRENCY}`);
  assert.ok(peak >= 2, `expected parallel warming, got peak=${peak}`);
});

test('cover cache read bounds concurrent disk reads to prevent EMFILE', async (t) => {
  assert.ok(Number.isInteger(COVER_READ_CONCURRENCY) && COVER_READ_CONCURRENCY >= 8 && COVER_READ_CONCURRENCY <= 128);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-cover-emfile-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const cache = createCoverCache({ dataDir: dir });
  const total = 120;
  for (let i = 1; i <= total; i++) {
    cache.write({
      workId: i,
      pageKey: null,
      artistId: 582,
      contentType: 'image/webp',
      bytes: Buffer.from(`img-${i}`),
    });
  }

  let inFlight = 0;
  let peak = 0;
  const origReadFile = fs.promises.readFile;
  fs.promises.readFile = async (...args) => {
    inFlight++;
    if (inFlight > peak) peak = inFlight;
    try {
      await new Promise((resolve) => setTimeout(resolve, 1));
      return await origReadFile(...args);
    } finally {
      inFlight--;
    }
  };
  t.after(() => { fs.promises.readFile = origReadFile; });

  const results = await Promise.all(
    Array.from({ length: total }, (_, i) => cache.read(i + 1, null)),
  );
  assert.equal(results.filter(Boolean).length, total);
  // Each cover read opens 2 files (meta + bin), so peak open readFile calls <= COVER_READ_CONCURRENCY * 2.
  assert.ok(peak <= COVER_READ_CONCURRENCY * 2, `peak concurrent readFile ${peak} exceeded ${COVER_READ_CONCURRENCY * 2}`);
});
