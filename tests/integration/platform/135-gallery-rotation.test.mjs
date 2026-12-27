import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { fixture, cookie } from './_gallery-accounts.mjs';

test('135 rotates and retries authentication without mixing partial pages', async context => {
  const { db, pool } = await fixture(context);
  const seen = [];
  async function* extract({ auth }) {
    seen.push(auth?.cookies.auth_token);
    if (auth?.cookies.auth_token === 'secret') {
      assert.deepEqual(auth.cookies, { auth_token: 'secret' });
      yield { author: { name: 'artist' }, tweet_id: 1, file_url: 'https://cdn.test/1.jpg' };
      throw Object.assign(new Error(), { outcome: 'auth_invalid' });
    }
  }
  const client = createPlatformClientFactory(db, extract, pool)('TWITTER');
  const get = () => client.fetchPosts({ tags: 'artist' });
  pool.save(cookie);
  const second = pool.save({ ...cookie, accountUid: 'bob', credential: 'auth_token=b' });
  pool.save({ ...cookie, accountUid: 'carol', credential: 'auth_token=c' });
  assert.deepEqual((await get()).works, []);
  assert.equal(pool.list()[0].loginState, 'lapsed');
  await get();
  await get();
  pool.enable(second.id, false);
  await get();
  assert.deepEqual(seen, ['secret', 'b', 'c', 'b', 'c']);
});

