import test from 'node:test';
import assert from 'node:assert/strict';
import { createGalleryCatalog } from '../../../src/server/platform/gallery-catalog.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { openDatabase, migrate } from '../../../src/server/db.js';

test('821 G leaves excess catalogs queued and permits images independently', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const db = openDatabase(':memory:');
  const held = Promise.withResolvers();
  context.after(() => {
    held.resolve({ ok: true });
    db.close();
  });
  migrate(db);
  const ports = createSitePorts({ db });
  const jobs = Array.from({ length: 20 }, () => ports.run('G', () => held.promise, { category: 'catalog' }));
  for (let count = 0; count < 20; count++) context.mock.timers.tick(400);
  assert.equal(ports.queued('G', 7897), 12);
  await ports.run('G', () => true, { category: 'cover' });
  held.resolve({ ok: true });
  for (let count = 0; count < 12; count++) {
    await new Promise(setImmediate);
    context.mock.timers.tick(400);
  }
  await Promise.all(jobs);
});

for (const site of ['G', 'TWITTER']) {
  test('821 ' + site + ' observes HTTP permits only', async () => {
    const events = [];
    const recorder = { attempt: port => events.push(port), done: token => events.push(token) };
    const catalog = createGalleryCatalog(async function* (query, observation) {
      assert.equal(observation.recorder, recorder);
      assert.equal(observation.port, 7897);
    }, site, 'https://gelbooru.com');
    const result = await catalog('artist', { kind: 'port', port: 7897, recorder });
    assert.equal(result.ok, true);
    assert.deepEqual(events, []);
  });
}
