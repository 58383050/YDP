import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { listenFree } from '../_listen.js';
import { call, startPlatformEnv } from './_fixture.js';
import { loadLocalCredentialKey } from '../../../src/server/credential-key.js';
import { createFactJournal } from '../../../src/server/platform/fact-journal.js';
import { platformFactsFile } from '../../../src/server/wiring/login-facts.js';

const root = path.resolve(import.meta.dirname, '../../..');
// Run the real entry point with an absent config file and no installed browser.
const preload = `data:text/javascript,${encodeURIComponent(`
  import fs from 'node:fs';
  const readFileSync = fs.readFileSync;
  const existsSync = fs.existsSync;
  fs.readFileSync = (file, ...args) => {
    if (file === ${JSON.stringify(path.join(root, 'config.json'))}) {
      throw Object.assign(new Error('fixture has no config file'), { code: 'ENOENT' });
    }
    return readFileSync(file, ...args);
  };
  fs.existsSync = (file) => /(?:chrome|msedge)\\.exe$/i.test(file) ? false : existsSync(file);
`)}`;

async function withMain(dataDir, run) {
  const reservation = http.createServer();
  const port = await listenFree(reservation);
  await new Promise((resolve) => reservation.close(resolve));
  const env = {
    ...process.env,
    R275_PORT: String(port),
    R275_DATA_DIR: dataDir,
    R275_LIBRARY_ROOT: path.join(dataDir, 'library'),
  };
  delete env.R275_CREDENTIAL_KEY;
  const child = spawn(process.execPath, ['--import', preload, 'src/server/main.js'], {
    cwd: root, env, stdio: ['ignore', 'ignore', 'pipe'],
  });
  const exited = once(child, 'exit');
  let stderr = '';
  child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk; });
  const base = `http://127.0.0.1:${port}`;
  try {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (child.exitCode !== null || child.signalCode !== null) break;
      const healthy = await fetch(`${base}/api/health`).then((response) => response.ok, () => false);
      if (healthy) return await run(base);
      await delay(100);
    }
    assert.fail(`main.js did not become ready: ${stderr}`);
  } finally {
    child.kill();
    await exited;
  }
}

async function assertLoginReachesBrowser(base, platform) {
  const response = await fetch(`${base}/api/platform/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ platform }),
  });
  assert.equal(response.status, 200);
  const flow = await response.json();
  assert.notEqual(flow.reason, 'credential_key_missing', platform);
  const status = await fetch(`${base}/api/platform/login/${flow.flowId}`);
  assert.equal(status.status, 200);
  assert.deepEqual(await status.json(), { ...flow, status: 'failed', reason: 'browser_not_found' });
}

test('839 main.js starts Pixiv and Danbooru login using the same local key after restart', { timeout: 30000 }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-839-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const dataDir = path.join(dir, '.data');
  const keyFile = path.join(dataDir, 'credential.key');

  const original = await withMain(dataDir, async (base) => {
    for (const platform of ['P', 'D']) await assertLoginReachesBrowser(base, platform);
    const key = fs.readFileSync(keyFile, 'utf8');
    assert.match(key, /^[\da-f]{64}$/);
    return key;
  });
  await withMain(dataDir, async (base) => {
    assert.ok(fs.readFileSync(keyFile, 'utf8') === original, 'local key must survive restart');
    for (const platform of ['P', 'D']) await assertLoginReachesBrowser(base, platform);
  });
});

test('1098 main.js revalidates the stored platform login and reads the port account after restart', { timeout: 30000 }, async (t) => {
  const cleanups = [];
  const hooks = { after: (fn) => cleanups.push(fn) };
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-1098-main-'));
  const portAccount = '/api/platform/ports/7907/account';
  const accounts = '/api/platform/accounts';
  try {
    const first = await startPlatformEnv(hooks, {
      dataDir,
      credentialKey: loadLocalCredentialKey(dataDir),
      browserLauncher: async () => ({
        cookies: async () => 'DSESS=d-ok-1',
        accountDetails: async () => ({ uid: 'd1', email: 'fixture@example.test' }),
        close: async () => {},
      }),
      request: async (url, { headers }) => {
        const response = await fetch(url, { headers });
        return { status: response.status, body: await response.text() };
      },
    });
    for (const [endpoint, body] of [['/api/platform/login', { platform: 'D' }], [portAccount]]) {
      const started = await call(first.origin, 'POST', endpoint, body);
      assert.equal(started.status, 200);
      for (let attempt = 0; attempt < 100 && first.login.getFlow(started.json.flowId).status !== 'success'; attempt += 1) {
        await delay(15);
      }
      assert.equal(first.login.getFlow(started.json.flowId).status, 'success');
    }
    await first.close();
    const facts = createFactJournal({ file: platformFactsFile(dataDir) });
    facts.append({ type: 'login_invalidated', platform: 'D', accountUid: 'd1' });
    await withMain(dataDir, async (base) => {
      assert.deepEqual((await call(base, 'GET', portAccount)).json, {
        accountUid: 'd1', name: 'dan', email: 'fixture@example.test',
      });
      let list;
      for (let attempt = 0; attempt < 100; attempt += 1) {
        list = (await call(base, 'GET', accounts)).json;
        if (list[0]?.loginState === 'valid') break;
        await delay(20);
      }
      assert.deepEqual(list, [{ platform: 'D', accountUid: 'd1', platformUsername: 'dan', loginState: 'valid' }]);
    });
  } finally {
    for (const close of cleanups.reverse()) await close();
    fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

async function seedDanbooruLogins(t, uids, beforeVerification = async () => {}) {
  const expired = new Set();
  const probes = [];
  const site = http.createServer(async (req, res) => {
    if (req.url !== '/profile.json') return res.writeHead(404).end();
    const uid = /^test-login=(d\d+)$/.exec(req.headers.cookie ?? '')?.[1];
    probes.push(uid);
    await beforeVerification(uid);
    if (!uid || expired.has(uid)) return res.writeHead(401).end();
    res.end(JSON.stringify({ id: uid, name: uid }));
  });
  const sitePort = await listenFree(site);
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-1098-restart-'));
  const cleanups = [];
  t.after(async () => {
    for (const close of cleanups.reverse()) await close();
    await new Promise((resolve) => site.close(resolve));
    fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  let current;
  const first = await startPlatformEnv({ after: (fn) => cleanups.push(fn) }, {
    dataDir,
    credentialKey: loadLocalCredentialKey(dataDir),
    browserLauncher: async () => ({
      cookies: async () => `test-login=${current}`,
      close: async () => {},
    }),
  });
  first.db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'D'")
    .run(`http://127.0.0.1:${sitePort}`);
  for (const uid of uids) {
    current = uid;
    const { status, json } = await call(first.origin, 'POST', '/api/platform/login', { platform: 'D' });
    assert.equal(status, 200);
    for (let attempt = 0; attempt < 100; attempt++) {
      const state = first.login.getFlow(json.flowId).status;
      if (state === 'success' || state === 'failed') break;
      await delay(15);
    }
    assert.equal(first.login.getFlow(json.flowId).status, 'success');
  }
  await first.close();
  return { dataDir, expired, probes };
}

test('1098 F-03 startup restores the most recent successful login and tries older valid credentials', { timeout: 30000 }, async (t) => {
  const { dataDir, expired, probes } = await seedDanbooruLogins(t, ['d1', 'd2']);
  async function check(expectedStates, expectedProbes) {
    probes.length = 0;
    await withMain(dataDir, async (base) => {
      let states;
      for (let attempt = 0; attempt < 100; attempt++) {
        const { status, json } = await call(base, 'GET', '/api/platform/accounts');
        assert.equal(status, 200);
        states = json.map(({ loginState }) => loginState);
        if (states.includes('valid')) break;
        await delay(20);
      }
      assert.deepEqual(states, expectedStates);
    });
    assert.deepEqual(probes, expectedProbes);
  }
  await check(['unknown', 'valid'], ['d2']);
  expired.add('d1');
  await check(['unknown', 'valid'], ['d2']);
  expired.delete('d1');
  expired.add('d2');
  await check(['valid', 'lapsed'], ['d2', 'd1']);
});

test('1098 F-03 disabling the candidate being verified still restores the other account', { timeout: 30000 }, async (t) => {
  const gate = Promise.withResolvers();
  const verifying = Promise.withResolvers();
  const accounts = '/api/platform/accounts';
  let starting = false;
  const { dataDir, probes } = await seedDanbooruLogins(t, ['d1', 'd2'], (uid) => {
    if (!starting || uid !== 'd2') return;
    verifying.resolve();
    return gate.promise;
  });
  probes.length = 0;
  starting = true;
  await withMain(dataDir, async (base) => {
    try {
      assert.equal(await Promise.race([verifying.promise.then(() => true), delay(3000, false, { ref: false })]), true);
      const disabled = await call(base, 'POST', `${accounts}/D/d2/disable`, { confirm: true });
      assert.deepEqual(disabled, { status: 200, json: { disabled: true, platform: 'D', accountUid: 'd2' } });
    } finally {
      gate.resolve();
    }
    const { status, json } = await call(base, 'GET', accounts);
    assert.equal(status, 200);
    assert.deepEqual(json, [{ platform: 'D', accountUid: 'd1', platformUsername: 'd1', loginState: 'valid' }]);
    assert.deepEqual(probes, ['d2', 'd1']);
  });
});

test('1098 F-04 a page opened during startup gets the verified state on its first account-list response', { timeout: 30000 }, async (t) => {
  const gate = Promise.withResolvers();
  const verifying = Promise.withResolvers();
  let starting = false;
  const { dataDir } = await seedDanbooruLogins(t, ['d1'], () => {
    if (!starting) return undefined;
    verifying.resolve();
    return gate.promise;
  });
  starting = true;
  await withMain(dataDir, async (base) => {
    await verifying.promise;
    const firstRead = call(base, 'GET', '/api/platform/accounts');
    try {
      assert.equal(await Promise.race([firstRead.then(() => 'returned'), delay(300, 'pending')]), 'pending');
    } finally {
      gate.resolve();
    }
    const { status, json } = await firstRead;
    assert.equal(status, 200);
    assert.deepEqual(json, [{ platform: 'D', accountUid: 'd1', platformUsername: 'd1', loginState: 'valid' }]);
  });
});
