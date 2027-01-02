import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createGalleryAccounts } from '../../../src/server/platform/accounts/gallery-accounts.js';

function setup(probe) {
  const db = openDatabase(':memory:');
  migrate(db);
  const pool = createGalleryAccounts(db, 'test-key', probe);
  return { db, pool };
}

test('784 Bluesky auto re-authenticates with saved password on auth_invalid and retries once', async context => {
  let probeCalls = 0;
  const { db, pool } = setup(async () => {
    probeCalls++;
    return 'valid';
  });
  context.after(() => db.close());

  const { id } = pool.save({ platform: 'BLUESKY', accountUid: 'user@example.com', credential: 'app-pass-1234' });
  await pool.verify(id, 'http://127.0.0.1:7897');
  assert.equal(probeCalls, 1);

  let collectCalls = 0;
  const res = await pool.run('BLUESKY', 'http://127.0.0.1:7897', async auth => {
    collectCalls++;
    assert.equal(auth.username, 'user@example.com');
    assert.equal(auth.password, 'app-pass-1234');
    if (collectCalls === 1) throw Object.assign(new Error('auth_invalid'), { outcome: 'auth_invalid' });
    return { ok: true, works: ['w1'] };
  });

  assert.deepEqual(res, { ok: true, works: ['w1'] });
  assert.equal(probeCalls, 2);
  assert.equal(collectCalls, 2);
  assert.equal(pool.list()[0].loginState, 'valid');
});

test('784 Bluesky marks lapsed when fresh password re-auth is rejected', async context => {
  let probeCalls = 0;
  const { db, pool } = setup(async () => {
    probeCalls++;
    return probeCalls === 1 ? 'valid' : 'lapsed';
  });
  context.after(() => db.close());

  const { id } = pool.save({ platform: 'BLUESKY', accountUid: 'user@example.com', credential: 'revoked-pass' });
  await pool.verify(id, 'http://127.0.0.1:7897');

  let collectCalls = 0;
  await assert.rejects(
    () => pool.run('BLUESKY', 'http://127.0.0.1:7897', async () => {
      collectCalls++;
      throw Object.assign(new Error('auth_invalid'), { outcome: 'auth_invalid' });
    }),
    err => err.outcome === 'auth_invalid',
  );

  assert.equal(probeCalls, 2);
  assert.equal(collectCalls, 1);
  assert.equal(pool.list()[0].loginState, 'lapsed');
});

test('784 Bluesky transient timeout during re-auth does not mark account lapsed', async context => {
  let probeCalls = 0;
  const { db, pool } = setup(async () => {
    probeCalls++;
    return probeCalls === 1 ? 'valid' : { loginState: 'unknown', reason: 'timeout' };
  });
  context.after(() => db.close());

  const { id } = pool.save({ platform: 'BLUESKY', accountUid: 'user@example.com', credential: 'app-pass-1234' });
  await pool.verify(id, 'http://127.0.0.1:7897');

  await assert.rejects(
    () => pool.run('BLUESKY', 'http://127.0.0.1:7897', async () => {
      throw Object.assign(new Error('auth_invalid'), { outcome: 'auth_invalid' });
    }),
    err => err.outcome === 'timeout',
  );

  assert.equal(probeCalls, 2);
  assert.equal(pool.list()[0].loginState, 'valid');
});

test('784 non-Bluesky platforms still mark lapsed immediately on auth_invalid', async context => {
  let probeCalls = 0;
  const { db, pool } = setup(async () => {
    probeCalls++;
    return 'valid';
  });
  context.after(() => db.close());

  const { id } = pool.save({ platform: 'TWITTER', accountUid: 'tw1', credential: 'auth_token=abc; ct0=def' });
  await pool.verify(id, 'http://127.0.0.1:7897');
  assert.equal(probeCalls, 1);

  await assert.rejects(
    () => pool.run('TWITTER', 'http://127.0.0.1:7897', async () => {
      throw Object.assign(new Error('auth_invalid'), { outcome: 'auth_invalid' });
    }),
    err => err.outcome === 'auth_invalid',
  );

  assert.equal(probeCalls, 1);
  assert.equal(pool.list()[0].loginState, 'lapsed');
});
