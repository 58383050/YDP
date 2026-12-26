import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { ajax, fakeClock, FULL } from './port-pool-helpers.js';

test('221 sparse multi-account Ajax rotates across qualified ports only', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  const ports = [7911, 7912, 7913, 7914, 7915, 7916];
  for (const port of ports) pool.setQualification(port, { ...FULL, cookieAccountUid: String(port) });
  const actual = [];
  for (let index = 0; index < ports.length; index++) {
    const grant = await pool.acquire(ajax({ accountUid: null, accountUids: ports.map(String) })).wait;
    actual.push(grant.port);
    assert.equal(grant.accountUid, String(grant.port));
    grant.release({ ok: true });
    clock.advance(3000);
  }
  assert.deepEqual(actual, ports);
});

test('239 a healthy port does not postpone recovery of timed-out bound ports', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const stop = new AbortController();
  context.after(() => stop.abort());
  const calls = [];
  const auth = createAuthorization({ candidates: () => [7911, 7915, 7917],
    login: { portCredentials: port => port === 7917 ? null : { accountUid: String(port), cookies: 'session' } },
    ports: { qualifyPort: async ({ port }) => {
      calls.push(port);
      return { qualified: port === 7911 || calls.length > 3, probe: port === 7915 ? 'timeout' : null };
    } } });
  await auth.prepareStartupPorts(async () => {}, stop.signal);
  context.mock.timers.tick(60000);
  await new Promise(setImmediate);
  assert.deepEqual(calls, [7911, 7915, 7917, 7915]);
});
