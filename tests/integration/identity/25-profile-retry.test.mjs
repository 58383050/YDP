import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createProfileCache } from '../../../src/server/identity/profile-cache.js';

test('25 startup joining a failed bounded request resumes the failed site', async context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  const load = createProfileCache(db);
  const bounded = load(site => site === 'Y' ? { status: 503 } : { status: 200, body: '[]' }, 1);
  const calls = [];
  const startup = load(site => {
    calls.push(site);
    return { status: 200, body: '[]' };
  }, Infinity, null, { signal: new AbortController().signal });
  await Promise.all([bounded, startup]);
  assert.deepEqual(calls, ['Y']);
});

test('25 retry failed page and retain malformed response error until recovery', async context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  const load = createProfileCache(db);
  const waits = [];
  const options = { wait: async ms => waits.push(ms), signal: new AbortController().signal };
  let calls = 0;
  await load(site => {
    if (site === 'D') return { status: 200, body: '[{}]' };
    if (++calls === 1) throw Error('timeout');
    if (calls === 2) return { status: 503 };
    return { status: 200, body: '[]' };
  }, Infinity, null, options);
  assert.equal(calls, 3);
  assert.ok(waits[1] > waits[0]);
  assert.equal(db.prepare('SELECT site FROM artist_profile_sync').get().site, 'Y');
  assert.equal(db.prepare('SELECT reason FROM artist_profile_error WHERE site=?').get('D').reason, 'invalid_rows');
  await load(() => ({ status: 200, body: '[]' }), Infinity, null, options);
  assert.equal(db.prepare('SELECT count(*) AS total FROM artist_profile_error').get().total, 0);
});

test('25 shutdown during rate limit backoff stops retries and retains error', async context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  const stop = new AbortController();
  const waits = [];
  await createProfileCache(db)(site => site === 'Y' ? { status: 429, headers: { retryAfter: '90' } }
    : { status: 200, body: '[]' }, Infinity, null, {
    signal: stop.signal, wait: async ms => { waits.push(ms); stop.abort(); },
  });
  assert.deepEqual(waits, [90000]);
  assert.equal(db.prepare('SELECT reason FROM artist_profile_error').get().reason, 'http_429');
});
