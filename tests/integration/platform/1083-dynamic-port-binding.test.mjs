import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { encryptCredential } from '../../../src/server/platform/accounts/credential-cipher.js';
import { createPortQualifier } from '../../../src/server/platform/port-qualification.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';

test('1083 dynamic Pixiv binding requires a verified session and deleting the port preserves the saved account', async context => {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const listener = createServer(socket => socket.end()).listen(0, '127.0.0.1');
  await once(listener, 'listening');
  context.after(() => listener.close());
  const { port } = listener.address();
  const repo = createAccountRepository(db);
  const id = repo.upsertAccount({ platform: 'P', accountUid: '88', platformUsername: 'test', now: 1 });
  repo.saveCredential(id, { ...encryptCredential('test-key', 'PHPSESSID=88_fixture'), now: 1 });
  const pool = createPortPool({ candidates: () => sitePorts.pixiv(), owner: ip => sitePorts.owner(ip) });
  const session = Promise.withResolvers();
  const seen = [];
  const qualifier = createPortQualifier({ pool, observeExit: target => pool.setExitMapping(target, '8.8.8.8'),
    verifySession: options => { seen.push(options); return session.promise; } });
  let verified;
  const login = createAccountLogin({ db, repo, credentialKey: 'test-key', onPortChanged: target => sitePorts.changed(target) });
  const sitePorts = createSitePorts({ db, pool, credentials: login.portCredentials, unbind: repo.deletePortAccount,
    wake() {}, launch: async ({ ready }) => ready('8.8.8.8'),
    qualify(target) {
      verified = qualifier.qualifyPort({ port: target, ...login.portCredentials(target) }, true);
      return verified;
    },
  });
  const routes = createPlatformRoutes({ repo, login, sitePorts });
  const bind = routes.find(route => route.method === 'PUT' && route.path.endsWith('/:port/account'));
  sitePorts.add({ source: 'P', port });
  await verified;
  assert.equal(seen.length, 0);
  assert.equal(pool.detailPorts().length, 0);
  bind.handler({ params: { port }, res: { setHeader() {} }, body: { platform: 'P', accountUid: '88' } });
  assert.equal(pool.detailPorts().length, 0);
  session.resolve({ ok: true });
  assert.equal((await verified).qualified, true);
  assert.deepEqual(seen.map(request => request.egress.port), [port]);
  assert.deepEqual(pool.detailPorts().map(entry => entry.port), [port]);
  sitePorts.remove({ source: 'P', port });
  assert.equal(pool.detailPorts().length, 0);
  assert.equal(login.portCredentials(port), null);
  assert.equal(repo.findActiveAccount('P', '88').id, id);
});
