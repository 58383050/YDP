import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { cacheImageComputation } from '../../../src/server/image/content-cache.js';
import { computeFingerprint } from '../../../src/server/image/raster.js';
import { createFingerprintStore, FINGERPRINT_TABLE_SQL } from '../../../src/server/similarity/fingerprint-store.js';

test('687 persistent fingerprint store survives cache reset and merges cleanly into main DB', async (context) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-fp-'));
  const fpPath = path.join(dir, 'fingerprints.db');
  let store1 = null;
  let store2 = null;
  let mainDb = null;
  context.after(() => {
    try { store1?.close(); } catch { /* ignore */ }
    try { store2?.close(); } catch { /* ignore */ }
    try { mainDb?.close(); } catch { /* ignore */ }
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const imgA = await sharp({ create: { width: 48, height: 48, channels: 3, background: '#336699' } }).png().toBuffer();
  const imgB = await sharp({ create: { width: 48, height: 48, channels: 3, background: '#cc4422' } }).png().toBuffer();

  let calls1 = 0;
  store1 = createFingerprintStore(fpPath);
  const read1 = cacheImageComputation(async (bytes) => {
    calls1 += 1;
    return computeFingerprint(bytes);
  }, store1);

  const fpA1 = await read1(imgA);
  const fpB1 = await read1(imgB);
  assert.equal(calls1, 2);
  store1.close();
  store1 = null;

  // Simulate fresh process / RAM LRU eviction: new store + new cache on same file
  let calls2 = 0;
  store2 = createFingerprintStore(fpPath);
  const read2 = cacheImageComputation(async (bytes) => {
    calls2 += 1;
    return computeFingerprint(bytes);
  }, store2);

  const fpA2 = await read2(Buffer.from(imgA));
  const fpB2 = await read2(Buffer.from(imgB));
  assert.equal(calls2, 0, `expected 0 recomputations on persistent hit, got ${calls2}`);
  assert.deepEqual(fpA2, fpA1);
  assert.deepEqual(fpB2, fpB1);
  store2.close();
  store2 = null;

  // Verify merge into main DB via ATTACH DATABASE
  mainDb = new DatabaseSync(':memory:');
  mainDb.exec(FINGERPRINT_TABLE_SQL);
  mainDb.exec(`ATTACH DATABASE '${fpPath.replace(/'/g, "''")}' AS fp`);
  mainDb.exec('INSERT OR IGNORE INTO main.cover_fingerprint SELECT * FROM fp.cover_fingerprint');
  mainDb.exec('DETACH DATABASE fp');
  const count = mainDb.prepare('SELECT count(1) AS n FROM cover_fingerprint').get().n;
  assert.equal(count, 2);
  mainDb.close();
  mainDb = null;
});

test('687 fingerprint store buffers small puts and flushes in batched transactions', async (context) => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  const store = createFingerprintStore(db, { batchSize: 4, flushMs: 200 });
  context.after(() => store.close());

  const makeFp = (byte) => ({ data: Buffer.alloc(2072, byte), mean: byte, variance: byte + 100 });
  store.put('k1', makeFp(1));
  store.put('k2', makeFp(2));
  store.put('k3', makeFp(3));

  // Immediate read hits pending buffer before disk flush
  assert.equal(store.get('k2')?.mean, 2);
  // Zero fragmented autocommit writes before batch threshold or flush
  assert.equal(db.prepare('SELECT count(1) AS n FROM cover_fingerprint').get().n, 0);

  // 4th put reaches batchSize=4 and commits all 4 in a single transaction
  const execSpy = context.mock.method(db, 'exec');
  store.put('k4', makeFp(4));
  assert.equal(db.prepare('SELECT count(1) AS n FROM cover_fingerprint').get().n, 4);
  assert.equal(execSpy.mock.calls.filter(c => c.arguments[0] === 'COMMIT').length, 1);

  // Remaining items below batchSize flush via close() or flush()
  store.put('k5', makeFp(5));
  assert.equal(db.prepare('SELECT count(1) AS n FROM cover_fingerprint').get().n, 4);
  store.flush();
  assert.equal(db.prepare('SELECT count(1) AS n FROM cover_fingerprint').get().n, 5);
  assert.equal(execSpy.mock.calls.filter(c => c.arguments[0] === 'COMMIT').length, 2);
});
