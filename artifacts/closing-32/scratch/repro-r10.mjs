// r10 红态复现：直接走 classifyObservation（与真实探活同一条分类入口）。
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const SAVED_URL = 'https://danbooru.donmai.us/users/123';
const BASE_URL = 'https://danbooru.donmai.us';
const title = '<title>db-3 - Danbooru</title>';

const cases = [
  ['standaloneMaintenance', '<main><h1>db-3</h1>\n<p>Temporarily unavailable. Please try again later.</p></main>', 'uncertain'],
  ['explicitPageErrorControl', '<main><h1>db-3</h1>\n<p>This page is temporarily unavailable. Please try again later.</p></main>', 'uncertain'],
  ['renderedAccessDenied', '<main><h1>db-3</h1><p>Access&nbsp;denied</p></main>', 'uncertain'],
  ['literalAccessDeniedControl', '<main><h1>db-3</h1><p>Access denied</p></main>', 'uncertain'],
  ['commissionPageStatus', '<main><article><header><h1>db-3</h1></header><p>My commission page is temporarily unavailable while I update prices.</p></article></main>', 'success'],
  ['commissionPageControl', '<main><article><header><h1>db-3</h1></header><p>My commission page is available while I update prices.</p></article></main>', 'success'],
  ['hiddenBreakInIdentity', '<main><h1><span>db-</span><br hidden><span>3</span></h1><p>Artist profile.</p></main>', 'success'],
  ['inlineIdentityControl', '<main><h1><span>db-</span><span>3</span></h1><p>Artist profile.</p></main>', 'success'],
];

const expected = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: BASE_URL,
  isHomepage: true,
  homepageUrl: SAVED_URL,
};

let bad = 0;
for (const [name, markup, want] of cases) {
  const obs = {
    ok: true,
    status: 200,
    finalUrl: SAVED_URL,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: `<html><head>${title}</head><body>${markup}</body></html>`,
  };
  const r = await classifyObservation(obs, expected);
  const ok = r.verdict === want;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name.padEnd(26)} want=${want.padEnd(9)} got=${r.verdict}${r.reason ? '/' + r.reason : ''}`);
}
console.log(`bad=${bad}/${cases.length}`);
process.exitCode = bad === 0 ? 0 : 1;
