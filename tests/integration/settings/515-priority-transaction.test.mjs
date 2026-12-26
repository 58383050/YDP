import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createSharedApp, restorePriorities, seedSource, snapshotPrefsAndOrders } from './_app-process.mjs';

const SAVED = '/api/settings/source-priorities';
let initialOrders;
const getApp = createSharedApp(before, after, {
  prefix: 'r275-515-tx-',
  setup: ({ db }) => {
    seedSource(db, 'X', { state: 'active' });
    seedSource(db, 'Z', { state: 'pending_verification' });
    initialOrders = snapshotPrefsAndOrders(db).orders;
  },
});

async function readOrders(request) {
  const res = await request('GET', SAVED);
  assert.equal(res.status, 200);
  return { image: res.body.image, name: res.body.name, tag: res.body.tag };
}

test('515 rejects before writing, rolls back a write failure, then commits editable orders with derived tags', async () => {
  const { db, request } = getApp();
  restorePriorities(db, initialOrders);
  const draft = {
    image: ['X', 'Y', 'P', 'D', 'G', 'R34', 'Z'],
    name: ['Y', 'X', 'D', 'P', 'G', 'R34', 'Z'],
    tag: ['Y', 'D', 'G', 'R34', 'X', 'P', 'Z'],
  };
  const beforeOrders = await readOrders(request);
  for (const invalid of [
    null,
    { ...draft, tag: null },
    { ...draft, tag: ['P', 'Y', 'D', 'G', 'R34', 'X', 'Z'] },
    { ...draft, tag: ['Y', 'P', 'D', 'G', 'R34', 'X', 'X'] },
    { ...draft, tag: ['Z', 'Y', 'P', 'D', 'G', 'R34', 'X'] },
    { ...draft, image: ['Z', 'X', 'Y', 'P', 'D', 'G', 'R34'] },
  ]) {
    const res = await request('PUT', SAVED, invalid);
    assert.equal(res.status, 400, JSON.stringify(invalid));
    assert.deepEqual(await readOrders(request), beforeOrders);
  }
  db.exec(`CREATE TRIGGER reject_name BEFORE UPDATE ON source_priority
    WHEN NEW.dimension = 'name' BEGIN SELECT RAISE(ABORT, 'name write failed'); END`);
  try {
    const failed = await request('PUT', SAVED, draft);
    assert.equal(failed.status, 500);
    assert.deepEqual(await readOrders(request), beforeOrders);
  } finally {
    db.exec('DROP TRIGGER IF EXISTS reject_name');
  }
  const saved = await request('PUT', SAVED, draft);
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body, draft);
  assert.deepEqual(await readOrders(request), draft);
});

test('515 PUT returns 400 for a malformed or illegal dimension and reads back the previous effective orders', async () => {
  const { db, request } = getApp();
  restorePriorities(db, initialOrders);
  const current = (await request('GET', SAVED)).body;
  const { available, movable, ...beforeOrders } = current;
  for (const body of [null, { ...beforeOrders, name: ['P', 'Y', 'D', 'G', 'R34', 'X', 'Z'] }]) {
    const res = await request('PUT', SAVED, body);
    assert.equal(res.status, 400);
    assert.deepEqual((await request('GET', SAVED)).body, { ...beforeOrders, available, movable });
  }
});
