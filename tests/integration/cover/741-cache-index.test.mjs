import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCoverCache } from '../../../src/server/cover/cache.js';

test('741 hot membership uses the index and an async miss invalidates it', async context => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-index-'));
  context.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const cache = createCoverCache({ dataDir });
  cache.write({ workId: 1, artistId: 1, bytes: Buffer.from('image') });
  const probes = context.mock.method(fs, 'existsSync');
  for (let count = 0; count < 100; count++) assert.ok(cache.has(1));
  assert.equal(probes.mock.callCount(), 0);
  fs.unlinkSync(path.join(dataDir, 'cover', '1_single.bin'));
  assert.equal(await cache.read(1), null);
  assert.equal(cache.has(1), false);
});
