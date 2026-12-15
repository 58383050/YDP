import test from 'node:test';
import assert from 'node:assert/strict';
import { firstPartySources } from '../../../src/server/platform/firstparty.js';
import { fixture, cookie } from './_gallery-accounts.mjs';

test('1098 persist encrypted, replace, pause, verify, resume and delete', async context => {
  const { db, pool, load } = await fixture(context);
  assert.deepEqual(Object.keys(pool.formats), [...firstPartySources, 'KONACHAN']);
  const { id } = pool.save(cookie);
  assert.equal(pool.list()[0].loginState, 'unknown');
  assert.ok(!JSON.stringify(pool.list()).includes('secret'));
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM platform_credential').all()).includes('secret'));
  assert.equal((await pool.verify(id)).loginState, 'valid');
  pool.enable(id, false);
  assert.equal(pool.list()[0].enabled, false);
  const restarted = load(async () => 'lapsed');
  restarted.enable(id, true);
  assert.equal((await restarted.verify(id)).loginState, 'lapsed');
  assert.equal(restarted.save({ ...cookie, credential: 'auth_token=new' }).id, id);
  assert.equal(pool.list()[0].loginState, 'unknown');
  assert.throws(() => pool.save({ ...cookie, platform: 'P' }));
  assert.throws(() => pool.save({ ...cookie, credential: cookie.credential.replace('.x.com', '.x.com.evil') }));
  pool.remove(id);
  assert.deepEqual(pool.list(), []);
  assert.equal(db.prepare('SELECT count(*) AS n FROM platform_credential').get().n, 0);
});

