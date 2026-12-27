// r9 实现对字符引用族的漏拦面（红态补充测量）：只替换 `&nbsp;` 会留下其余形态。
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const T = '<title>db-3 - Danbooru</title>';
const acct = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: 'https://danbooru.donmai.us',
  isHomepage: true,
  homepageUrl: 'https://danbooru.donmai.us/users/123',
};
const cases = { nbsp: '&nbsp;', decimal: '&#160;', hex: '&#xA0;', spaceRef: '&#32;', ensp: '&ensp;', emsp: '&emsp;' };
let leaked = 0;
for (const [name, ref] of Object.entries(cases)) {
  const obs = {
    ok: true,
    status: 200,
    finalUrl: acct.homepageUrl,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: `<html><head>${T}</head><body><main><h1>db-3</h1><p>Access${ref}denied</p></main></body></html>`,
  };
  const r = await classifyObservation(obs, acct);
  if (r.verdict !== 'uncertain') leaked += 1;
  console.log(`${name.padEnd(9)} verdict=${r.verdict}`);
}
console.log(`leaked=${leaked}/${Object.keys(cases).length}`);
