import { isNormalHomepage } from '../../../src/server/account-health/page-identity.js';

const page = (message) => ({ body: `<html><head><title>db-3 - Danbooru</title></head><body><main><h1>db-3</h1><p>${message}</p></main></body></html>` });

const cases = [
  ['artistRequestsFromNewClients', 'Artist profile. Temporarily unavailable for requests from new clients. Existing clients can still contact me.', true],
  ['artistRequestsFromNewClientsControl', 'Artist profile. Temporarily unavailable for commissions from new clients. Existing clients can still contact me.', true],
  ['artistPortraitRequestsUppercase', 'Artist profile. Temporarily unavailable for PORTRAIT requests.', true],
  ['artistPortraitRequestsLowercase', 'Artist profile. Temporarily unavailable for portrait requests.', true],
  ['siteRequestsFromNetwork', 'Temporarily unavailable for requests from this network. Please try again later.', false],
  ['siteApiRequests', 'Temporarily unavailable for API requests. Please try again later.', false],
  ['siteApiRequestsForWork', 'Temporarily unavailable for API requests for this work. Please try again later.', false],
  ['siteApiRequestsForWorkExplicitSubject', 'This site is temporarily unavailable for API requests for this work. Please try again later.', false],
];

let bad = 0;
for (const [name, message, expected] of cases) {
  const actual = isNormalHomepage(page(message), 'db-3');
  const ok = actual === expected;
  if (!ok) bad += 1;
  console.log(`${ok ? 'OK ' : 'BAD'} ${name}: expected=${expected ? 'normal' : 'unavailable'} actual=${actual ? 'normal' : 'unavailable'}`);
}
console.log(`BAD=${bad}`);
process.exit(bad === 0 ? 0 : 1);
