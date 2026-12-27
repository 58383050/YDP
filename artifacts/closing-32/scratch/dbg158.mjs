import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { initialPlan, DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { verifiedHomepageUrl } from '../../../src/server/identity/account-homepage.js';

const START = 1_700_000_000_000;
const PIXIV = 'https://www.pixiv.net';
const Y_SAVED = 'https://yande.re/user/show/yd-name';
const db = openDatabase(':memory:');
migrate(db);
const urls = [];
const accounts = [
  { id: 1, platform: 'P', accountUid: '12345', bindingEvidence: [] },
  { id: 2, platform: 'y', accountUid: 'yd-name', bindingEvidence: [{ kind: 'homepage_link', url: Y_SAVED }] },
  { id: 3, platform: 'y', accountUid: 'no-home', bindingEvidence: [] },
];
const now = { v: START + 30 * DAY_MS };
const health = createAccountHealthServices({
  db,
  clock: () => now.v,
  publish: () => {},
  baseUrl: PIXIV,
  fetchGet: async (url) => {
    urls.push(url);
    return { ok: true, status: 200, finalUrl: url, redirectedOffDomain: false, errorKind: null, headers: { accountUid: url.includes('12345') ? '12345' : 'yd-name', pageKind: 'profile', requiresLogin: false, cfMitigated: '', retryAfter: '', contentType: 'text/html' }, body: '' };
  },
  accountOf: () => null,
  identityAccounts: () => accounts,
  homepageOf: (account) => { const v = verifiedHomepageUrl(account, PIXIV); console.log('homepageOf', account.id, v); return v; },
});
for (const account of accounts) health.repo.putRecord({ accountId: account.id, state: 'disabled', version: 1, plan: initialPlan(START) });
const { probeTarget } = await import('../../../src/server/platform/profile.js');
console.log('target2', probeTarget(accounts[1], PIXIV, (a, b) => verifiedHomepageUrl(a, b)));
console.log('verified2', verifiedHomepageUrl(accounts[1], PIXIV));
const traces = await health.runDueProbes();
console.log('urls', JSON.stringify(urls));
console.log('traces', JSON.stringify(traces));
for (const account of accounts) console.log(account.id, JSON.stringify(health.repo.getRecord(account.id).plan));
db.close();
