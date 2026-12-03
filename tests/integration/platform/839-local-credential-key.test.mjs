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
