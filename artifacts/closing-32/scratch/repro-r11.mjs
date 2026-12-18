// r11 复现：review-r11.md §「保存主页的 HTTP 200 仍有误恢复与漏恢复」的 6 个样本。
// 直接走分类入口 classifyObservation，夹具与既有单测一致（D 站已保存主页、无平台身份头、HTTP 200）。
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const SAVED_URL = 'https://danbooru.donmai.us/users/123';
const ACCOUNT = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: 'https://danbooru.donmai.us',
  isHomepage: true,
  homepageUrl: SAVED_URL,
};

function obs(markup) {
  return {
    ok: true,
    status: 200,
    finalUrl: SAVED_URL,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: `<html><head><title>db-3 - Danbooru</title></head><body>${markup}</body></html>`,
  };
}

const cases = [
  ['causeNotice', '<main><h1>db-3</h1><p>Temporarily unavailable due to high traffic. Please try again later.</p></main>', 'uncertain'],
  ['causeNoticeControl', '<main><h1>db-3</h1><p>This page is temporarily unavailable due to high traffic. Please try again later.</p></main>', 'uncertain'],
  ['profileSecondClause', '<main><h1>db-3</h1><p>This page shows my work; requests are unavailable until January.</p></main>', 'success'],
  ['profileSecondClauseControl', '<main><h1>db-3</h1><p>This page shows my work; requests are open until January.</p></main>', 'success'],
  ['accessSpaceAlias', '<main><h1>db-3</h1><p>Access&NonBreakingSpace;denied</p></main>', 'uncertain'],
  ['accessSpaceControl', '<main><h1>db-3</h1><p>Access&nbsp;denied</p></main>', 'uncertain'],
];

let bad = 0;
for (const [kind, markup, want] of cases) {
  const r = await classifyObservation(obs(markup), ACCOUNT);
  const ok = r.verdict === want;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${kind.padEnd(28)} want=${want} got=${r.verdict}/${r.reason}`);
}
console.log(`bad=${bad}/${cases.length}`);
process.exit(bad === 0 ? 0 : 1);
