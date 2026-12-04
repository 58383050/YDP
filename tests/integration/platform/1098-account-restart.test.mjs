import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { invalidateSession } from '../../../src/server/platform/sessions.js';
import { call, startPlatformEnv } from './_fixture.js';

const yande = '/api/platform/ports/8377/account';
const portsLogin = '/api/platform/ports/7907/account';

async function login(env, endpoint, body) {
  const started = await call(env.origin, 'POST', endpoint, body);
  assert.equal(started.status, 200);
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const flow = env.login.getFlow(started.json.flowId);
    if (flow.status === 'success') return;
    assert.notEqual(flow.status, 'failed', flow.reason);
    await delay(10);
  }
  assert.fail('login timed out');
}

test('1098 port identity and email survive service restart', async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-1098-'));
  const first = await startPlatformEnv(t, {
    dataDir,
    browserLauncher: async () => ({
      cookies: async () => 'yande=test-session',
      accountDetails: async () => ({ uid: '42', username: 'yande-user', email: 'fixture@example.test' }),
      close: async () => {},
    }),
  });
  try {
    await login(first, yande);
    await first.close();
    invalidateSession(8377);
    const second = await startPlatformEnv(t, { dataDir });
    try {
      assert.deepEqual((await call(second.origin, 'GET', yande)).json, {
        accountUid: '42', name: 'yande-user', email: 'fixture@example.test',
      });
      assert.equal((await call(second.origin, 'DELETE', yande)).status, 200);
      await second.close();
      const third = await startPlatformEnv(t, { dataDir });
      try {
        assert.equal((await call(third.origin, 'GET', yande)).json, null);
      } finally {
        await third.close();
      }
    } finally {
      await second.close();
    }
  } finally {
    await first.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('1098 a port account with no email can save a note and reload it after restart', async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-1098-'));
  const first = await startPlatformEnv(t, {
    dataDir,
    browserLauncher: async () => ({
      cookies: async () => 'DSESS=d-ok-1',
      accountDetails: async () => null,
      close: async () => {},
    }),
    request: async () => ({ status: 200, body: JSON.stringify({ id: 'd1', name: 'dan' }) }),
  });
  try {
    await login(first, portsLogin);
    const patch = (body) => call(first.origin, 'PATCH', portsLogin, body);
    assert.equal((await patch({ accountUid: 'previous', note: 'other account' })).status, 409);
    assert.equal((await patch({ accountUid: 'd1', note: '工作账号' })).status, 200);
    await first.close();
    invalidateSession(7907);
    const second = await startPlatformEnv(t, { dataDir });
    try {
      assert.deepEqual((await call(second.origin, 'GET', portsLogin)).json, {
        accountUid: 'd1', name: 'dan', email: null, note: '工作账号',
      });
    } finally {
      await second.close();
    }
  } finally {
    await first.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
