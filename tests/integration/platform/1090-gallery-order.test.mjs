import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';

test('1090 registration preserves disabled sources and orders first parties before native Boorus', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const priority = createPriorityResolver(db);
  priority.registerNewSource('S');
  priority.registerGalleryBoorus();
  priority.registerNewSource('TWITTER');
  const registry = createAdapterRegistry(db);
  registry.disable('G');
  priority.registerGalleryBoorus();
  assert.equal(registry.getState('G').state, 'disabled');
  assert.equal(registry.getState('R34').state, 'active');
  for (const dimension of ['image','name']) {
    assert.deepEqual(priority.orderFor(dimension).slice(-4), ['TWITTER','G','R34','S']);
  }
  assert.deepEqual(priority.orderFor('tag'), ['Y', 'D', 'G', 'R34', 'S', 'P', 'TWITTER']);
});
