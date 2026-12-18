import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortRun } from '../../../src/server/crawl/port-run.js';
import { buildPortView } from '../../../src/server/crawl/port-observer-query.js';

test('221 incremental views preserve history, late completion, expired window and cross-port switches', () => {
  const run = createPortRun({ latestObservationPerPort: () => new Map(), latestNodeRefPerPort: () => new Map() }, 1);
  const rows = [];
  function append(port, ts, outcome, chainId, source = 'G') {
    const id = rows.length + 1;
    const row = { id, port, ts, kind: 'request', outcome, detail: { kind: 'ajax', source, chainId, elapsedMs: outcome === 'pending' ? undefined : 8 } };
    rows.push(row);
    run.append(id, row);
  }
  append(7897, 10, 'pending', 'first');
  append(7897, 12, '429', 'switch');
  append(7900, 15, 'ok', 'switch');
  append(7897, 11, 'ok', 'older');
  append(7897, 501, 'ok', 'fourth');
  append(7897, 510, 'ok', 'fifth', 'R34');
  append(7897, 400000, 'pending', 'last');
  function compare(now) {
    const allRows = rows.toSorted((left, right) => right.ts - left.ts || right.id - left.id);
    for (const source of [undefined, 'G', 'R34']) {
      const selected = allRows.filter(row => row.port === 7897 && (!source || row.detail.source === source));
      const facts = { port: 7897, now, runStart: 1, hasActiveWork: true, includeEvents: false };
      const actual = run.select(7897, source, now);
      assert.deepEqual(buildPortView({ ...facts, ...actual }), buildPortView({ ...facts, rows: selected, allRows }));
      assert.deepEqual(buildPortView({ ...facts, ...actual, includeEvents: true }).events,
        buildPortView({ ...facts, rows: selected, allRows, includeEvents: true }).events);
    }
  }
  compare(400010);
  rows[0].outcome = '4xx';
  rows[0].status = 404;
  rows[0].detail.elapsedMs = 123;
  run.complete(1, { status: 404, outcome: '4xx', detail_json: JSON.stringify(rows[0].detail) });
  compare(800000);
  for (let index = 0; index < 10000; index++) append(7897, 900000 + index * 300, 'ok', 'id' + index);
  assert.ok(run.select(7897, 'G', 4000000).rows.length < 1100);
  compare(4000000);
});
