import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MockAgent, setGlobalDispatcher } from 'undici';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { commitAction } from '../../../src/server/account-health/human-actions.js';
import { verifiedHomepageUrl } from '../../../src/server/identity/account-homepage.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dbg946-'));
const db = openDatabase(path.join(dir, 'r275.db'));
migrate(db);
const repo = createIdentityRepository(db);
const artistId = registerArtist(repo);
const accountId = writeBinding(repo, { artistId, platform: 'P', accountUid: '18026', origin: 'manual' }).account.id;
const h0 = createAccountHealthServices({ db, clock: () => Date.now(), publish: () => {}, accountOf: (id) => repo.getAccount(id), identityAccounts: () => repo.listAllAccounts() });
commitAction(h0.repo.getRecord(accountId), 'disable', { nowMs: Date.now(), hasOpenFault: false, save: (n) => h0.repo.putRecord(n) });

const agent = new MockAgent();
agent.enableNetConnect();
const profileHtml = '<!DOCTYPE html><html><head><meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026","name":"x"}}}\'></head><body></body></html>';
agent.get('https://www.pixiv.net').intercept({ path: '/users/18026' }).reply(200, (opts) => { console.log('HIT', JSON.stringify(opts)); return profileHtml; }, { headers: { 'content-type': 'text/html' } }).persist();
agent.get('https://www.pixiv.net').intercept({ path: '/ajax/user/18026?full=1' }).reply(200, { error: false, body: { userId: 18026 } }, { headers: { 'content-type': 'application/json' } }).persist();
setGlobalDispatcher(agent);

const health = createAccountHealthServices({
  db,
  clock: () => Date.now(),
  publish: () => {},
  baseUrl: 'https://www.pixiv.net',
  accountOf: (id) => repo.getAccount(id),
  identityAccounts: () => repo.listAllAccounts(),
  archiveConfirmedOf: () => false,
  homepageOf: (account) => verifiedHomepageUrl(account, 'https://www.pixiv.net'),
});
console.log('homepage', verifiedHomepageUrl(repo.getAccount(accountId), 'https://www.pixiv.net'));
const { httpGet } = await import('../../../src/server/platform/http-get.js');
const { classifyObservation } = await import('../../../src/server/account-health/probe-verdict.js');
const obs = await httpGet('https://www.pixiv.net/users/18026');
console.log('obs', JSON.stringify({ status: obs.status, finalUrl: obs.finalUrl, headers: obs.headers, err: obs.errorKind, off: obs.redirectedOffDomain }));
console.log('verdict', JSON.stringify(await classifyObservation(obs, { platform: 'P', accountUid: '18026', baseUrl: 'https://www.pixiv.net', isHomepage: true, homepageUrl: 'https://www.pixiv.net/users/18026' })));
const traces = await health.runner.checkArchivedAccounts([{ accountId, platform: 'P', accountUid: '18026', lastCheckedAt: 0, homepageUrl: 'https://www.pixiv.net/users/18026' }], { nowMs: Date.now(), batch: true });
console.log('traces', JSON.stringify(traces));
const result = await health.reviewArchivedAccounts();
console.log('result', JSON.stringify(result));
console.log('record', JSON.stringify(health.repo.getRecord(accountId)));
db.close();
fs.rmSync(dir, { recursive: true, force: true });
