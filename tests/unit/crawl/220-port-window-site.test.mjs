import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPortView, deriveFrequency, WINDOW_MS } from '../../../src/server/crawl/port-observer-query.js';

test('213/220 only recent pending requests count as in flight and prevent idle', () => {
  const rows = [1, 2, 3].map(ts => ({ kind: 'request', ts, outcome: 'pending', port: 7897 }));
  rows[1].kind = 'exit-check';
  const view = buildPortView({ port: 7897, rows, allRows: rows, now: WINDOW_MS + 2, runStart: 0, exit: 'fixture' });
  assert.equal(view.inflight, 1);
  assert.equal(view.status, 'running');
  const stale = buildPortView({ port: 7897, rows, allRows: rows, now: WINDOW_MS + 4, runStart: 0, exit: 'fixture' });
  assert.equal(stale.inflight, null);
  assert.equal(stale.status, 'unknown');
});

test('226 site Ajax frequency uses the configured interval', () => {
  for (const [source, interval] of [['D', 800], ['Y', 800], ['G', 400], ['R34', 1000]]) {
    const rows = [0, interval].map(ts => ({ kind: 'request', ts, detail: { source, kind: 'ajax' } }));
    const frequency = () => deriveFrequency(rows, { runStart: 0, hasActiveWork: true });
    assert.equal(frequency().abnormal, false, source);
    rows[1].ts--;
    assert.equal(frequency().abnormal, true, source);
  }
});
