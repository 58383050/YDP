import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loginEnv, realImport, serve } from './_exit-fixture.mjs';

test('1105 failure to stop import leaves external sign-in available and exit can be retried', async (t) => {
  const opened = [];
  const login = loginEnv(t, (url) => opened.push(url));
  const { importDomain: importing } = realImport(t);
  const shutdown = importing.shutdown;
  let attempts = 0;
  importing.shutdown = () => {
    if (++attempts === 1) throw new Error('import_cleanup_failed');
    return shutdown();
  };
  const { call } = await serve(t, login, { importDomain: importing });
  const [failed, failure] = await call('/api/exit');
  assert.equal(failed, 500);
  assert.equal(failure.error, 'import_cleanup_failed');
  assert.equal((await login.startLogin('D', 7907)).status, 'awaiting');
  assert.equal(opened.length, 1);
  const [completed, result] = await call('/api/exit');
  assert.equal(completed, 200);
  assert.deepEqual(result, { ok: true });
  assert.throws(() => login.startLogin('P', 7911), { message: 'app_exiting' });
});
