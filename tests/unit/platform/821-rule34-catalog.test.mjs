import test from 'node:test';
import assert from 'node:assert/strict';
import { createGalleryCatalog } from '../../../src/server/platform/gallery-catalog.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { openDatabase, migrate } from '../../../src/server/db.js';

test('821 R34 catalog backlog stays queued while images can still start', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const ports = createSitePorts({ db });
  const held = Promise.withResolvers();
  const jobs = Array.from({ length: 6 }, () => ports.run('R34', () => held.promise, { category: 'catalog' }));
  for (let count = 0; count < 6; count++) context.mock.timers.tick(1000);
  assert.equal(ports.queued('R34', 7897), 3);
  await ports.run('R34', () => true, { category: 'cover' });
  context.mock.timers.tick(1000);
  await ports.run('R34', () => true, { category: 'detail' });
  assert.equal(ports.queued('R34', 7897), 3);
  held.resolve({ ok: true });
  await Promise.resolve();
  for (let count = 0; count < 3; count++) context.mock.timers.tick(1000);
  await Promise.all(jobs);
});

test('821 R34 catalog does not claim a network attempt before worker permission', async () => {
  const events = [];
  const recorder = { attempt: port => events.push(port), done: token => events.push(token) };
  const catalog = createGalleryCatalog(async function* (query, observation) {
    assert.deepEqual(events, []);
    assert.equal(observation.recorder, recorder);
    assert.equal(observation.port, 7897);
  }, 'R34', 'https://rule34.xxx');
  const result = await catalog('artist', { kind: 'port', port: 7897, recorder });
  assert.equal(result.ok, true);
  assert.deepEqual(events, []);
});
