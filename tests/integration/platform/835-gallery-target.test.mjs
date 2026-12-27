import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { fixture, cookie } from './_gallery-accounts.mjs';

test('835 malformed target never triggers an account probe', async context => {
  let probes = 0;
  const { db, pool } = await fixture(context, async () => { probes++; return 'lapsed'; });
  pool.save(cookie);
  const client = createPlatformClientFactory(db, undefined, pool)('TWITTER');
  assert.equal((await client.fetchPosts({ tags: 'id:bad!x' })).ok, false);
  assert.equal(probes, 0);
});

