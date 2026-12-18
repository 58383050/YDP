import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { startPriorityServer } from './_priority-server.mjs';

test('515 rejects before writing, rolls back a write failure, then commits editable orders with derived tags', (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const priority = createPriorityResolver(db);
  priority.registerNewSource('X');
  priority.registerNewSource('Z');
  db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  const draft = {
    image: ['X', 'Y', 'P', 'D', 'Z'],
    name: ['Y', 'X', 'D', 'P', 'Z'],
    tag: ['Y', 'D', 'X', 'P', 'Z'],
  };
  const read = () => Object.fromEntries(Object.keys(draft).map((key) => [key, priority.orderFor(key)]));
  const before = read();
  for (const invalid of [
    null, { ...draft, tag: null }, { ...draft, tag: ['P', 'Y', 'D', 'X', 'Z'] },
    { ...draft, tag: ['Y', 'P', 'D', 'X', 'X'] },
    { ...draft, tag: ['Z', 'Y', 'P', 'D', 'X'] },
  ]) {
    assert.throws(() => priority.reorderAll(invalid), { status: 400 });
    assert.deepEqual(read(), before);
  }
  db.exec(`CREATE TRIGGER reject_name BEFORE UPDATE ON source_priority
    WHEN NEW.dimension = 'name' BEGIN SELECT RAISE(ABORT, 'name write failed'); END`);
  assert.throws(() => priority.reorderAll(draft), /name write failed/);
  assert.deepEqual(read(), before);
  db.exec('DROP TRIGGER reject_name');
  assert.deepEqual(priority.reorderAll(draft), draft);
  assert.deepEqual(read(), draft);
});

test('515 PUT returns 400 for a malformed or illegal dimension and reads back the previous effective orders', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  const priority = createPriorityResolver(db);
  const server = await startPriorityServer(priority, db);
  t.after(async () => {
    await server.close();
    db.close();
  });
  const get = async () => (await fetch(server.url)).json();
  const { available, ...before } = await get();
  for (const body of [null, { ...before, name: ['P', 'Y', 'D'] }]) {
    const response = await fetch(server.url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, 400);
    assert.deepEqual(await get(), { ...before, available });
  }
});
