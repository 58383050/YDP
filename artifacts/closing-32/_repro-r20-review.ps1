Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
@'
import test from 'node:test';
import assert from 'node:assert/strict';
import { m3Fixture, seedAccount, call } from './tests/integration/account-health/_fixture.js';
import { createAccountHealthServices } from './src/server/account-health/routes.js';
import { DAY_MS, RECHECK_MS } from './src/server/account-health/probe-plan.js';

const notice = '<h1>Maintenance in progress</h1><p>Please try again later.</p>';
const pixivHead = '<title>18026 - pixiv</title>'
  + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';
const cases = [
  { name: 'saved404ImplicitBody', status: 404, body: '<!doctype html><title>Maintenance</title>' + notice, expected: 'uncertain' },
  { name: 'saved404ExplicitBodyControl', status: 404, body: '<!doctype html><title>Maintenance</title><body>' + notice + '</body>', expected: 'uncertain' },
  { name: 'saved404NoNoticeControl', status: 404, body: '<!doctype html><title>Not Found</title><h1>Not Found</h1>', expected: 'still_not_recovered' },
  { name: 'pixivImplicitBody', pixiv: true, body: '<!doctype html>' + pixivHead + notice, expected: 'uncertain' },
  { name: 'pixivExplicitBodyControl', pixiv: true, body: '<!doctype html>' + pixivHead + '<body>' + notice + '</body>', expected: 'uncertain' },
  { name: 'savedUsernameStartsWithUnavailable', uid: 'unavailablealice', body: '<html><title>unavailablealice - Danbooru</title><body><h1>unavailablealice</h1><p>Gallery and profile.</p></body></html>', expected: 'success' },
  { name: 'savedNormalUsernameControl', uid: 'availablealice', body: '<html><title>availablealice - Danbooru</title><body><h1>availablealice</h1><p>Gallery and profile.</p></body></html>', expected: 'success' },
];

for (const {name,status=200,pixiv=false,uid=pixiv?'18026':'db-3',body,expected} of cases) test(name, async (t) => {
  const fx = await m3Fixture(t);
  const site = pixiv ? 'P' : 'D';
  const acc = await seedAccount(fx, {platform: site, accountUid: uid});
  const baseUrl = pixiv ? 'https://www.pixiv.net' : fx.platform.baseUrl;
  const homepage = baseUrl + (pixiv ? '/users/18026' : '/users/123');
  const artistApi = baseUrl + '/ajax/user/18026?full=1';
  let now = fx.START_MS;
  const requests = [];
  const fetchGet = async (url) => {
    requests.push(url);
    assert.ok(url === homepage || url === artistApi, url);
    return {ok: true, status: 200, finalUrl: url, redirectedOffDomain: false,
      errorKind: null, headers: {contentType: url === homepage ? 'text/html' : 'application/json',
        requiresLogin: false, retryAfter: ''},
      body: url === homepage ? body : {error: false, body: {userId: 18026}}};
  };
  const health = createAccountHealthServices({
    db: fx.db, baseUrl, clock: () => now, publish() {},
    accountOf: (id) => fx.identityRepo.getAccount(id),
    identityAccounts: () => fx.identityRepo.listAllAccounts(),
    homepageOf: () => homepage, fetchGet: pixiv ? fetchGet : undefined,
  });
  const disabled = await call(fx.api, '/api/accounts/' + acc.accountId + '/action', {
    method: 'POST', body: {action: 'disable'},
  });
  assert.equal(disabled.status, 200);
  if (!pixiv) fx.platform.set('/users/123', {status,body});
  now += 30 * DAY_MS;
  const [trace] = await health.runDueProbes();
  assert.equal(pixiv ? requests[0] : fx.platform.requests.at(-1)?.path, pixiv ? homepage : '/users/123');
  const record = health.repo.getRecord(acc.accountId);
  console.log(name, trace.verdict, record.state, record.plan.nextDueAt, 'P-api-calls='+requests.filter((url)=>url===artistApi).length);
  assert.equal(trace.verdict, expected);
  assert.equal(record.state, expected === 'success' ? 'active' : 'disabled');
  if (expected === 'uncertain') {
    assert.equal(record.plan.nextDueAt, now + RECHECK_MS);
    assert.equal(requests.includes(artistApi), false);
  }
  if (expected === 'success') assert.equal(record.plan.nextDueAt, 0);
});
'@ | node --input-type=module -
exit $LASTEXITCODE
