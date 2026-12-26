Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
@'
import test from 'node:test';
import assert from 'node:assert/strict';
import { m3Fixture, seedAccount, call } from './tests/integration/account-health/_fixture.js';
import { createAccountHealthServices } from './src/server/account-health/routes.js';
import { DAY_MS } from './src/server/account-health/probe-plan.js';

const pixiv = 'https://www.pixiv.net/users/18026';
const artistApi = 'https://www.pixiv.net/ajax/user/18026?full=1';
const cases = [
  { name: 'pixivVisibleMaintenance', site: 'P', notice: '<p>Temporarily unavailable for maintenance. Please try again later.</p>', expected: 'uncertain' },
  { name: 'pixivHiddenMaintenance', site: 'P', notice: '<p hidden>Temporarily unavailable for maintenance.</p>', expected: 'success' },
  { name: 'pixivCleanHomepage', site: 'P', notice: '', expected: 'success' },
  { name: 'savedUnavailable', site: 'D', notice: '<p>Unavailable. Please try again later.</p>', expected: 'uncertain' },
  { name: 'savedTemporarilyUnavailable', site: 'D', notice: '<p>Temporarily unavailable. Please try again later.</p>', expected: 'uncertain' },
  { name: 'saved404WithMaintenance', site: 'D', status: 404, notice: '<p>Temporarily unavailable for maintenance. Please try again later.</p>', expected: 'uncertain' },
  { name: 'saved404WithoutNotice', site: 'D', status: 404, notice: '', expected: 'still_not_recovered' },
];

for (const { name, site, notice, expected, status = 200 } of cases) test(name, async (t) => {
  const fx = await m3Fixture(t);
  const uid = site === 'P' ? '18026' : 'db-3';
  const acc = await seedAccount(fx, { platform: site, accountUid: uid });
  const homepage = site === 'P' ? pixiv : fx.platform.baseUrl + '/users/123';
  const baseUrl = site === 'P' ? 'https://www.pixiv.net' : fx.platform.baseUrl;
  const requests = [];
  const response = { ok: true, status: 200, redirectedOffDomain: false, errorKind: null };
  const headers = { contentType: 'text/html', requiresLogin: false, retryAfter: '' };
  const injectedFetch = async (url) => {
    requests.push(url);
    if (url === pixiv) return {
      ...response, finalUrl: url, headers,
      body: '<html><head><title>18026 - pixiv</title>'
        + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>'
        + '</head><body><h1>18026</h1>' + notice + '</body></html>',
    };
    assert.equal(url, artistApi);
    return { ...response, finalUrl: url, headers: { contentType: 'application/json' },
      body: { error: false, body: { userId: 18026 } } };
  };
  let now = fx.START_MS;
  const health = createAccountHealthServices({
    db: fx.db,
    baseUrl,
    clock: () => now,
    publish() {},
    fetchGet: site === 'P' ? injectedFetch : undefined,
    accountOf: (id) => fx.identityRepo.getAccount(id),
    identityAccounts: () => fx.identityRepo.listAllAccounts(),
    homepageOf: () => homepage,
  });
  const disabled = await call(fx.api, '/api/accounts/' + acc.accountId + '/action', {
    method: 'POST', body: { action: 'disable' },
  });
  assert.equal(disabled.status, 200);
  if (site === 'D') fx.platform.set('/users/123', {
    status,
    body: '<html><head><title>db-3 - Danbooru</title></head><body><main><h1>db-3</h1>'
      + notice + '</main></body></html>',
  });
  now += 30 * DAY_MS;
  const traces = await health.runDueProbes();
  assert.equal(traces.length, 1, JSON.stringify(traces));
  assert.equal(site === 'D' ? fx.platform.requests.at(-1)?.path : requests[0],
    site === 'D' ? '/users/123' : pixiv);
  const record = health.repo.getRecord(acc.accountId);
  console.log(name, traces[0].verdict, record.state, record.plan.nextDueAt,
    'reason=' + (record.plan.lastObservation?.reason ?? '-'), 'P-api-calls=' + requests.filter((u) => u === artistApi).length);
  assert.equal(traces[0].verdict, expected);
  assert.equal(record.state, expected === 'success' ? 'active' : 'disabled');
  assert.equal(record.plan.nextDueAt === 0, expected === 'success');
});
'@ | node --input-type=module -
exit $LASTEXITCODE
