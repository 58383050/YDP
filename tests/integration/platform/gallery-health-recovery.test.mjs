import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_gallery-accounts.mjs';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';

const account = { platform: 'BLUESKY', accountUid: 'artist.test', credential: 'test-pass' };

test('594 simultaneous catalogs with separate observers share one login request per exit', async t => {
  const check = Promise.withResolvers();
  const calls = [];
  const { pool } = fixture(t, ({ proxy }) => {
    calls.push(proxy);
    return check.promise;
  });
  pool.save(account);
  const run = port => pool.run(account.platform, 'http://127.0.0.1:' + port, () => port,
    account.accountUid, { port, recorder: { attempt() {}, done() {} } });
  const catalogs = [run(7897), run(7897), run(8100)];
  check.resolve('valid');
  assert.deepEqual(await Promise.all(catalogs), [7897, 7897, 8100]);
  assert.deepEqual(calls, ['http://127.0.0.1:7897', 'http://127.0.0.1:8100']);
});

test('626 inconclusive probes preserve the last login verdict and dispatch capacity', async t => {
  let answer = 'valid';
  const proxies = [];
  const { db, pool } = fixture(t, ({ proxy }) => {
    proxies.push(proxy);
    return answer;
  });
  const ports = createSitePorts({ db, wake() {}, launch: async ({ ready }) => {
    ready('8.8.8.8');
  } });
  const { id } = pool.save(account);
  const source = account.platform;
  ports.add({ source, port: 8100 });
  ports.link(source, 8100, account.accountUid, true);
  for (const state of ['valid', 'lapsed', 'valid']) {
    answer = state;
    assert.equal((await pool.verify(id)).loginState, state);
    for (const httpStatus of [202, 403, 429, 502, 504]) {
      answer = { loginState: 'unknown', httpStatus };
      assert.deepEqual(await pool.verify(id), answer);
      assert.equal(pool.list()[0].loginState, state);
      assert.equal(ports.capacity(source), state === 'valid' ? 2 : 1);
    }
  }
  assert.ok(proxies.every(proxy => proxy === 'http://127.0.0.1:8100'));
  assert.equal(await ports.run(source, route => route.accountUid, { onlyPort: 8100 }), account.accountUid);
});

test('1098 thrown rate limit notifies the route and preserves the caller error', async t => {
  const { db } = fixture(t);
  const events = [];
  const ports = createSitePorts({ db, wake() {}, onRateLimited: event => events.push(event) });
  const error = Object.assign(Error('limited'), { status: 429, retryAfter: '7' });
  await assert.rejects(ports.run('TUMBLR', () => { throw error; }), cause => cause === error);
  assert.deepEqual(events.map(({ source, retryAfter }) => [source, retryAfter]), [['TUMBLR', '7']]);
});
