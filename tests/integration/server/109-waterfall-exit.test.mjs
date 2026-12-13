import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAvailability } from '../../../src/server/platform/works/availability.js';

test('109 waterfall source lookup must not scan all sources per card while exit waits', t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const plans = [];
  const availability = createAvailability({
    prepare(sql) {
      plans.push(...db.prepare('EXPLAIN QUERY PLAN ' + sql).all(7).map(row => row.detail));
      return db.prepare(sql);
    },
  });
  availability.listByWork(7);
  assert.match(plans.join(' '), /SEARCH work_source .*work_id=/);
});
