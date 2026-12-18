// r12 复现：review-r12.md 的 F-12 反例。
// ① D 站保存主页：两种错误页误恢复、一种正常资料页漏恢复、两种等价空白写法。
// ② P 站共享解码器：`&QuOt;` 是 HTML 不识别的混合大小写名，不得解成有效引号。
// 直接走分类入口 classifyObservation；夹具与既有单测一致，P 站回执本地注入。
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
  ['networkRequestNotice', '<main><h1>db-3</h1><p>Temporarily unavailable for requests from this network. Please try again later.</p></main>', 'uncertain'],
  ['networkRequestNoticeControl', '<main><h1>db-3</h1><p>This page is temporarily unavailable for requests from this network. Please try again later.</p></main>', 'uncertain'],
  ['customCommissions', '<main><h1>db-3</h1><p>Temporarily unavailable for custom commissions.</p></main>', 'success'],
  ['customCommissionsControl', '<main><h1>db-3</h1><p>Temporarily unavailable for commissions.</p></main>', 'success'],
  ['legacySpace', '<main><h1>db-3</h1><p>Access&nbsp denied</p></main>', 'uncertain'],
  ['legacySpaceControl', '<main><h1>db-3</h1><p>Access&nbsp; denied</p></main>', 'uncertain'],
];

let bad = 0;
for (const [kind, markup, want] of cases) {
  const r = await classifyObservation(obs(markup), ACCOUNT);
  const ok = r.verdict === want;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${kind.padEnd(28)} want=${want} got=${r.verdict}/${r.reason}`);
}

const origin = 'https://www.pixiv.net';
const accountUid = '18026';
const json = JSON.stringify({ user: { 18026: { userId: accountUid } } });
const pixiv = [
  ['literalWithSvg', json, '<svg viewBox="0 0 1 1"/>', 'success'],
  ['lowercaseQuote', json.replaceAll('"', '&quot;'), '', 'success'],
  ['standardUppercaseQuote', json.replaceAll('"', '&QUOT;'), '', 'success'],
  ['nonEntityMixedQuote', json.replaceAll('"', '&QuOt;'), '', 'uncertain'],
  ['doubleEncodedQuote', json.replaceAll('"', '&amp;QUOT;'), '', 'uncertain'],
  ['unclosedSvg', json, '<svg>', 'uncertain'],
];
for (const [name, content, svg, expected] of pixiv) {
  const paths = [];
  const result = await classifyObservation({
    status: 200,
    finalUrl: `${origin}/users/${accountUid}`,
    headers: { contentType: 'text/html' },
    body: `<html><body>${svg}<meta name="preload-data" content='${content}'></body></html>`,
  }, {
    platform: 'P',
    accountUid,
    baseUrl: origin,
    isHomepage: true,
    fetchGet(url) {
      paths.push(new URL(url).pathname + new URL(url).search);
      return { ok: true, status: 200, body: { error: false, body: { userId: 18026 } } };
    },
  });
  const ok = result.verdict === expected && JSON.stringify(paths)
    === JSON.stringify(expected === 'success' ? ['/ajax/user/18026?full=1'] : []);
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name.padEnd(28)} want=${expected} got=${result.verdict}/${result.reason} ${JSON.stringify(paths)}`);
}

console.log(`bad=${bad}/${cases.length + pixiv.length}`);
process.exit(bad === 0 ? 0 : 1);
