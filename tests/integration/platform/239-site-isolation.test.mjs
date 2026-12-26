import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';

function setup(context) {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const lanes = new Map();
  const pool = createPortPool({ owner: ip => ports.owner(ip) });
  const ports = createSitePorts({ db, pool, wake() {}, launch: async lane => lanes.set(lane.port, lane) });
  return { lanes, ports, pool };
}

test('239 同站独占出口，Twitter 与 P 可双向复用同一 IP', context => {
  const { lanes, ports, pool } = setup(context);
  for (const port of [8020, 8021]) ports.add({ source: 'TWITTER', port });
  const twitter = lanes.get(8020);
  assert.deepEqual(twitter.reserved(), [7897]);
  assert.equal(twitter.ready('8.8.8.8'), true);
  assert.equal(pool.exitOwner('8.8.8.8', 7914), null);
  pool.setExitMapping(7914, '8.8.8.8');
  assert.equal(twitter.occupied('8.8.8.8'), false);
  assert.equal(lanes.get(8021).ready('8.8.8.8'), false);
  assert.equal(pool.exitOwner('8.8.8.8', 7915), 7914);
});

test('821 共享 7897 的 R34 与 G 分别计槽和冷却', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const { ports } = setup(context);
  const hold = Promise.withResolvers();
  const active = Array.from({ length: 3 }, () => ports.run('R34', () => hold.promise));
  const started = [];
  const start = source => ports.run(source, route => started.push([source, route.port]));
  context.mock.timers.tick(1000);
  context.mock.timers.tick(1000);
  const first = start('G');
  assert.deepEqual(started, [['G', 7897]]);
  hold.resolve({ status: 429, retryAfter: '7' });
  await Promise.all([...active, first]);
  const waiting = start('R34');
  const second = start('G');
  context.mock.timers.tick(399);
  assert.deepEqual(started, [['G', 7897]]);
  context.mock.timers.tick(1);
  assert.deepEqual(started, [['G', 7897], ['G', 7897]]);
  context.mock.timers.tick(7000);
  await Promise.all([waiting, second]);
  assert.deepEqual(started.at(-1), ['R34', 7897]);
});
