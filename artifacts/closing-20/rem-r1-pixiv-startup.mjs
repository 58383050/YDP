import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { openDatabase, migrate } from '../../src/server/db.js';
import { createIdentityRepository } from '../../src/server/identity/repository.js';
import { writeBinding } from '../../src/server/identity/binding.js';
import { createAccountRepository } from '../../src/server/platform/accounts/repository.js';
import { encryptCredential } from '../../src/server/platform/accounts/credential-cipher.js';
import { listenFree } from '../../tests/integration/_listen.js';
import { fakePixiv } from '../../tests/integration/platform/_fixture.js';
import { startApp } from '../../tests/integration/settings/_app-process.mjs';

function preloadCode(fakeOrigin) {
  const moduleUrl = new URL('../../src/server/platform/http-get.js', import.meta.url).href;
  const transport = `
    export * from ${JSON.stringify(moduleUrl + '?fixture-real')};
    import { httpGet as actual } from ${JSON.stringify(moduleUrl + '?fixture-real')};
    export function httpGet(url, options = {}) {
      if (String(url) === 'https://api.ipify.org') {
        return options.egress?.port === 7911
          ? { ok: true, status: 200, body: '8.8.8.8' }
          : { ok: false, status: 0, errorKind: 'connection' };
      }
      if (String(url).startsWith(${JSON.stringify(fakeOrigin + '/')})) {
        if (options.egress?.port !== 7911) throw new Error('Missing fixture port grant');
        return actual(url, { ...options, egress: { kind: 'direct' } });
      }
      throw new Error('Unexpected fixture network destination');
    }
  `;
  return `
    import net from 'node:net';
    import { registerHooks } from 'node:module';
    const connect = net.connect;
    net.connect = (options, ...args) => connect(
      options?.host === '127.0.0.1' && options.port >= 7911 && options.port <= 7918
        ? { ...options, port: ${new URL(fakeOrigin).port} } : options, ...args);
    registerHooks({ load(url, context, next) {
      return url === ${JSON.stringify(moduleUrl)}
        ? { format: 'module', shortCircuit: true, source: ${JSON.stringify(transport)} }
        : next(url, context);
    } });
  `;
}

test('239/1098 production startup acquires a qualified Pixiv port using controller evidence', async (t) => {
  const fake = await fakePixiv(t);
  const controller = createServer((req, res) => {
    if (req.url !== '/proxies/PX-7911') return res.writeHead(404).end();
    res.end(JSON.stringify({ now: 'fixture-node', all: ['fixture-node'] }));
  });
  const controllerPort = await listenFree(controller);
  t.after(() => controller.close());
  const envKeys = ['NODE_OPTIONS', 'R275_CREDENTIAL_KEY', 'R275_CLASH_RUNTIME_FILE'];
  const original = envKeys.map((key) => [key, process.env[key]]);
  t.after(() => {
    for (const [key, value] of original) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const { dir, db, request } = await startApp(t, { prepare(_libraryRoot, dataDir) {
    const preload = path.join(dataDir, 'transport.mjs');
    writeFileSync(preload, preloadCode(fake.origin));
    const runtimeFile = path.join(dataDir, 'clash-verge.yaml');
    writeFileSync(runtimeFile, `external-controller: 127.0.0.1:${controllerPort}\n`);
    process.env.NODE_OPTIONS = `--import=${pathToFileURL(preload).href}`;
    process.env.R275_CREDENTIAL_KEY = 'fixture-key';
    process.env.R275_CLASH_RUNTIME_FILE = runtimeFile;
    const seed = openDatabase(path.join(dataDir, 'r275.db'));
    try {
      migrate(seed);
      seed.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'P'").run(fake.origin);
      const accounts = createAccountRepository(seed);
      const now = Date.now();
      const id = accounts.upsertAccount({ platform: 'P', accountUid: '777', platformUsername: 'fixture', now });
      accounts.saveCredential(id, { ...encryptCredential('fixture-key', 'PHPSESSID=777_sid-ok-1'), now });
      accounts.bindPortAccount(7911, { id });
      const identity = createIdentityRepository(seed);
      const artistId = identity.createArtist({ status: 'pending_identity' });
      writeBinding(identity, { artistId, accountUid: '123', platform: 'P', displayName: 'fixture' });
    } finally {
      seed.close();
    }
  } });
  const facts = path.join(dir, 'platform-facts.jsonl');
  let result;
  for (let attempt = 0; attempt < 240 && !result; attempt += 1) {
    const lines = readFileSync(facts, { encoding: 'utf8', flag: 'a+' }).trim().split('\n').filter(Boolean);
    result = lines.map(JSON.parse).find(({ type }) => type === 'refresh_round_completed');
    if (!result) await delay(25);
  }
  assert.deepEqual([result?.completed, result?.pending], [1, 0]);
  assert.match(db.prepare("SELECT node_ref FROM port_observation WHERE port = 7911 AND kind = 'exit-check'").get().node_ref,
    /^node-[0-9a-f]{16}$/);
  assert.ok(fake.requests.some(({ path: requestPath }) => requestPath === '/ajax/user/123/profile/all'));
  const { body } = await request('GET', '/api/dashboard/ports');
  assert.notEqual(body.pixiv.find(({ port }) => port === 7911).status, 'pending');
  t.diagnostic('real main.js: 7911 node evidence persisted; startup refresh completed=1 pending=0');
});
