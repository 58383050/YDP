import test from 'node:test';
import assert from 'node:assert/strict';
import { firstPartySources } from '../../../src/server/platform/firstparty.js';
import { fixture, cookie } from './_gallery-accounts.mjs';

test('1098 persist encrypted, replace, pause, verify, resume and delete', async context => {
  const { db, pool, load } = await fixture(context);
  assert.deepEqual(Object.keys(pool.formats), [...firstPartySources, 'G', 'R34']);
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

test('1098 TWITTER deduplicates by twid across different labels and keeps distinct twid separate', async context => {
  const { pool } = await fixture(context);
  const first = pool.save({ platform: 'TWITTER', accountUid: 'alice_handle', credential: 'auth_token=tok1; twid=u%3D123456' });
  const dup = pool.save({ platform: 'TWITTER', accountUid: 'alice@example.com', credential: 'auth_token=tok2; twid=u=123456' });
  assert.equal(dup.id, first.id);
  assert.equal(dup.accountUid, 'alice_handle');
  assert.equal(dup.deduplicated, true);
  assert.equal(pool.list().length, 1);
  assert.equal(pool.list()[0].accountUid, 'alice_handle');
  const other = pool.save({ platform: 'TWITTER', accountUid: 'bob@example.com', credential: 'auth_token=tok3; twid=u%3D999999' });
  assert.notEqual(other.id, first.id);
  assert.equal(other.deduplicated, undefined);
  assert.equal(pool.list().length, 2);
});

