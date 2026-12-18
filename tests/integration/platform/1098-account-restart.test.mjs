import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { invalidateSession } from '../../../src/server/platform/sessions.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { listenFree } from '../_listen.js';
import { call, startPlatformEnv } from './_fixture.js';

const yande = '/api/platform/ports/8377/account';
const portsLogin = '/api/platform/ports/7907/account';

async function login(env, endpoint, cookie) {
  const started = await call(env.origin, 'POST', endpoint);
  assert.equal(started.status, 200);
  const imported = await call(env.origin, 'POST', endpoint, { flowId: started.json.flowId, cookie });
  assert.equal(imported.json.status, 'success', imported.json.reason);
}

test('1098 port identity and email survive service restart', async (t) => {
  const site = createServer((req, res) => {
    assert.equal(req.url, '/user/edit');
    assert.equal(req.headers.cookie, 'user_info=42%3Byande');
    res.setHeader('Set-Cookie', ['user_info=42%3Byande; Path=/', 'user_id=42; Path=/']);
    res.end('<input name="user[name]" value="yande-user"><input name="user[email]" value="fixture@example.test">');
  });
  const sitePort = await listenFree(site);
  t.after(() => site.close());
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-1098-'));
  const first = await startPlatformEnv(t, {
    dataDir,
    request: (url, { egress, ...options }) => httpGet(url, options),
  });
  first.db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'Y'").run(`http://127.0.0.1:${sitePort}`);
  try {
    await login(first, yande, 'user_info=42%3Byande');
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
    request: async () => ({ status: 200, body: JSON.stringify({ id: 'd1', name: 'dan' }) }),
  });
  try {
    await login(first, portsLogin, 'DSESS=d-ok-1');
    const patch = (body) => call(first.origin, 'PATCH', portsLogin, body);
    assert.equal((await patch({ accountUid: 'previous', note: 'other account' })).status, 409);
    assert.equal((await patch({ accountUid: 'd1', note: '工作账号' })).status, 200);
    await first.close();
    invalidateSession('D');
    const second = await startPlatformEnv(t, { dataDir });
    try {
      assert.deepEqual((await call(second.origin, 'GET', portsLogin)).json, {
        accountUid: 'd1', name: 'dan', email: null, note: '工作账号', bound: true, savedLoginState: 'unknown',
      });
    } finally {
      await second.close();
    }
  } finally {
    await first.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
