import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { startPriorityServer } from './_priority-server.mjs';

test('514 GET reads all three persisted orders and only lists accepted sources as available', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  const priority = createPriorityResolver(db);
  priority.registerNewSource('X');
  const server = await startPriorityServer(priority, db);
  t.after(async () => {
    await server.close();
    db.close();
  });
  const response = await fetch(server.url);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    image: ['P', 'Y', 'D', 'X'], name: ['Y', 'D', 'P', 'X'], tag: ['Y', 'D', 'P', 'X'],
    available: ['D', 'P', 'Y'],
    movable: [],
  });
});
