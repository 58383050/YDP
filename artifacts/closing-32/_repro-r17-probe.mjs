// r17 探针：直接走 classifyObservation，逐例打印 verdict / reason。
import { classifyObservation } from '../../src/server/account-health/probe-verdict.js';

const SAVED_URL = 'https://danbooru.donmai.us/users/123';
const ACCOUNT = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: 'https://danbooru.donmai.us',
  isHomepage: true,
  homepageUrl: SAVED_URL,
};
const notice = (message) => `<main><h1>db-3</h1><p>${message}</p></main>`;
const obs = (markup) => ({
  ok: true,
  status: 200,
  finalUrl: SAVED_URL,
  redirectedOffDomain: false,
  errorKind: null,
  headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
  body: `<html><head><title>db-3 - Danbooru</title></head><body>${markup}</body></html>`,
});

const cases = [
  ['siteMaintenanceWorkResumes',
    'Temporarily unavailable for maintenance, work resumes shortly. Please try again later.', 'uncertain'],
  ['siteMaintenanceWorkWillResumeControl',
    'Temporarily unavailable for maintenance, work will resume shortly. Please try again later.', 'uncertain'],
  ['artistDiscordServerIconDesignRequests',
    'Artist profile. Temporarily unavailable for Discord server icon design requests. Existing clients can still contact me.', 'success'],
  ['artistDiscordIconDesignRequestsControl',
    'Artist profile. Temporarily unavailable for Discord icon design requests. Existing clients can still contact me.', 'success'],
  ['siteCoordinatedApiRequestsControl',
    'Temporarily unavailable for API and browser requests. Please try again later.', 'uncertain'],
];

let bad = 0;
for (const [kind, message, expected] of cases) {
  const r = await classifyObservation(obs(notice(message)), ACCOUNT);
  const ok = r.verdict === expected;
  if (!ok) bad += 1;
  console.log(`${ok ? 'OK ' : 'BAD'} ${kind} expected=${expected} actual=${r.verdict} reason=${r.reason}`);
}
console.log(`BAD=${bad}`);
process.exitCode = bad === 0 ? 0 : 1;
