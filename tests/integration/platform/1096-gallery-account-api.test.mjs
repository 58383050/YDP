import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../settings/_app-process.mjs';
import { cookie } from './_gallery-accounts.mjs';

test('1096 main serves isolated gallery account CRUD without returning secrets', async context => {
  const { request } = await startApp(context);
  const base = '/api/platform/gallery-accounts';
  const { body: { id } } = await request('POST', base, cookie);
  assert.ok(id);
  assert.deepEqual((await request('GET', '/api/platform/accounts')).body, []);
  const row = `${base}/${id}`;
  assert.equal((await request('PATCH', row, { enabled: false })).status, 200);
  const result = await request('GET', base);
  assert.deepEqual(result.body.accounts, [{ id, platform:'TWITTER', accountUid:'alice', enabled:false, loginState:'unknown' }]);
  assert.equal((await request('DELETE', row)).status, 200);
  assert.equal((await request('POST', `${row}/verify`)).status, 404);
});

