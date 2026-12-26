import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seedSource, startApp } from './_app-process.mjs';

test('514 GET reads all three persisted orders and only lists accepted sources as available', async (t) => {
  const { db, request } = await startApp(t);
  seedSource(db, 'X', { state: 'pending_verification' });
  const response = await request('GET', '/api/settings/source-priorities');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    image: ['Y', 'P', 'D', 'G', 'R34', 'X'],
    name: ['Y', 'D', 'P', 'G', 'R34', 'X'],
    tag: ['Y', 'D', 'G', 'R34', 'P', 'X'],
    available: ['D', 'G', 'P', 'R34', 'Y'],
    movable: ['G', 'R34'],
  });
});
