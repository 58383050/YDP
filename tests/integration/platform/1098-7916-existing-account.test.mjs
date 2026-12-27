import assert from 'node:assert/strict';
import test from 'node:test';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { encryptCredential } from '../../../src/server/platform/accounts/credential-cipher.js';

test('1098 7916 references the selected encrypted Pixiv account without changing 7911-7915', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const repo = createAccountRepository(db);
  const changed = [];
  const login = createAccountLogin({ db, repo, credentialKey: 'fixture', onPortChanged: port => changed.push(port) });
  for (let port = 7911; port <= 7915; port++) {
    const id = repo.upsertAccount({ platform: 'P', accountUid: String(port), platformUsername: 'artist', now: 1 });
    repo.saveCredential(id, { ...encryptCredential('fixture', `PHPSESSID=${port}_fixture`), now: 1 });
    repo.bindPortAccount(port, { id });
  }
  const snapshot = () => db.prepare('SELECT * FROM platform_credential ORDER BY account_id').all();
  const before = snapshot();
  login.bindPort(7916, 'P', '7912');
  assert.deepEqual(changed, [7916]);
  assert.deepEqual(login.portCredentials(7916), login.portCredentials(7912));
  assert.deepEqual(snapshot(), before);
  assert.throws(() => login.bindPort(7916, 'P', '7911'), { message: 'port_account_occupied' });
  assert.equal(login.portCredentials(7916).accountUid, '7912');
});
