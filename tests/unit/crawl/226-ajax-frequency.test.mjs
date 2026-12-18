import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveFrequency } from '../../../src/server/crawl/port-observer-query.js';

test('226 small Ajax starts count but interleaved images do not', () => {
  const rows = [
    { port: 7911, ts: 0, kind: 'request', detail: { kind: 'ajax', batchCount: 0 } },
    { port: 7911, ts: 800, kind: 'request', detail: { kind: 'image', batchCount: 200 } },
    { port: 7911, ts: 1599, kind: 'request', detail: { kind: 'ajax', batchCount: 1 } },
  ];
  const scope = { runStart: 0, hasActiveWork: true };
  assert.equal(deriveFrequency(rows, scope).abnormal, true);
  rows[2].ts = 1600;
  assert.equal(deriveFrequency(rows, scope).abnormal, false);
});
