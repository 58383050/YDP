// CLOSING-32 整改 r15 自查矩阵：保存主页 200 的告示归属（站点接口 vs 账号主人接稿范围）。
// r14 的 54 例全量保留，另加 r15 的两项回归与同类：
// ① 接口词修饰的是委托对象（`Discord server icon commissions`），不是请求的去向；
// ② 逗号连接的后一子句（`work will be completed shortly`）不属于前一句的 `for` 补语。
// 只走公开分类入口，不触库、不发请求。用法：node artifacts/closing-32/_repro-r15-matrix.mjs
import { classifyObservation } from '../../src/server/account-health/probe-verdict.js';

const SAVED = 'https://danbooru.donmai.us/users/123';
const TITLE = '<title>db-3 - Danbooru</title>';
const wrap = (inner) => `<main><h1>db-3</h1>${inner}</main>`;
const cases = [
  // r13 基线（接稿范围）
  ['for commissions', '<p>Temporarily unavailable for commissions.</p>', 'success'],
  ['for requests', '<p>Currently unavailable for requests.</p>', 'success'],
  ['custom illustration commissions', '<p>Temporarily unavailable for custom illustration commissions.</p>', 'success'],
  ['custom commissions', '<p>Temporarily unavailable for custom commissions.</p>', 'success'],
  ['to new clients', '<p>Temporarily unavailable to new clients.</p>', 'success'],
  ['while I update', '<p>Currently unavailable while I update my price list.</p>', 'success'],
  ['I am unavailable', '<p>I am currently unavailable for commissions.</p>', 'success'],
  ['my commission page', '<p>My commission page is temporarily unavailable while I update prices.</p>', 'success'],
  ['commissions, while I', '<p>Temporarily unavailable for commissions, while I update prices.</p>', 'success'],
  ['Patreon commissions', '<p>Temporarily unavailable for Patreon commissions.</p>', 'success'],
  ['NSFW commissions', '<p>Temporarily unavailable for NSFW commissions.</p>', 'success'],
  ['watercolor commissions', '<p>Temporarily unavailable for watercolor commissions.</p>', 'success'],
  ['NSFW requests', '<p>Temporarily unavailable for NSFW requests.</p>', 'success'],
  ['commissions from clients', '<p>Temporarily unavailable for commissions from new clients.</p>', 'success'],
  // r13 基线（站点告示）
  ['API requests', '<p>Temporarily unavailable for API requests. Please try again later.</p>', 'uncertain'],
  ['api requests', '<p>Temporarily unavailable for api requests.</p>', 'uncertain'],
  ['requests to the API', '<p>Temporarily unavailable for requests to the API.</p>', 'uncertain'],
  ['network requests', '<p>Temporarily unavailable for network requests.</p>', 'uncertain'],
  ['gRPC requests', '<p>Temporarily unavailable for gRPC requests.</p>', 'uncertain'],
  ['HTTP requests', '<p>Currently unavailable for HTTP requests.</p>', 'uncertain'],
  ['requests from this network', '<p>Temporarily unavailable for requests from this network. Please try again later.</p>', 'uncertain'],
  ['bare notice', '<p>Temporarily unavailable.</p>', 'uncertain'],
  ['this page', '<p>This page is temporarily unavailable.</p>', 'uncertain'],
  ['for maintenance', '<p>Temporarily unavailable for maintenance.</p>', 'uncertain'],
  ['due to high traffic', '<p>Temporarily unavailable due to high traffic.</p>', 'uncertain'],
  ['while we upgrade', '<p>Temporarily unavailable while we upgrade our servers.</p>', 'uncertain'],
  ['until January', '<p>Temporarily unavailable until January.</p>', 'uncertain'],
  ['&Tab;', '<p>Access&Tab;denied</p>', 'uncertain'],
  ['&#9;', '<p>Access&#9;denied</p>', 'uncertain'],
  ['&ThickSpace;', '<p>Access&ThickSpace;denied</p>', 'uncertain'],
  ['&NewLine;', '<p>Access&NewLine;denied</p>', 'uncertain'],
  // r14：请求来源是客户群（接稿对象）
  ['requests from new clients', '<p>Temporarily unavailable for requests from new clients. Existing clients can still contact me.</p>', 'success'],
  ['requests from customers', '<p>Temporarily unavailable for requests from customers.</p>', 'success'],
  ['requests from my patrons', '<p>Temporarily unavailable for requests from my patrons.</p>', 'success'],
  ['requests from returning clients', '<p>Temporarily unavailable for requests from returning clients.</p>', 'success'],
  ['requests and commissions', '<p>Temporarily unavailable for requests and commissions.</p>', 'success'],
  // r14：大小写不改变归属
  ['PORTRAIT requests', '<p>Artist profile. Temporarily unavailable for PORTRAIT requests.</p>', 'success'],
  ['Portrait Requests', '<p>Artist profile. Temporarily unavailable for Portrait Requests.</p>', 'success'],
  ['ALL CAPS portrait', '<p>ARTIST PROFILE. TEMPORARILY UNAVAILABLE FOR PORTRAIT REQUESTS.</p>', 'success'],
  ['ALL CAPS commissions', '<p>TEMPORARILY UNAVAILABLE FOR COMMISSIONS.</p>', 'success'],
  ['ALL CAPS clients', '<p>TEMPORARILY UNAVAILABLE TO NEW CLIENTS.</p>', 'success'],
  ['ALL CAPS API', '<p>TEMPORARILY UNAVAILABLE FOR API REQUESTS.</p>', 'uncertain'],
  ['ALL CAPS network', '<p>TEMPORARILY UNAVAILABLE FOR REQUESTS FROM THIS NETWORK.</p>', 'uncertain'],
  // r14：接口名后的名词补语不再被当成服务名词
  ['API requests for this work', '<p>Temporarily unavailable for API requests for this work. Please try again later.</p>', 'uncertain'],
  ['api requests for this work', '<p>Temporarily unavailable for api requests for this work. Please try again later.</p>', 'uncertain'],
  ['API REQUESTS FOR THIS WORK', '<p>TEMPORARILY UNAVAILABLE FOR API REQUESTS FOR THIS WORK.</p>', 'uncertain'],
  ['API requests for this artwork', '<p>Temporarily unavailable for API requests for this artwork.</p>', 'uncertain'],
  // r14：请求去向/来源对象是接口/基础设施
  ['requests from the API', '<p>Temporarily unavailable for requests from the API.</p>', 'uncertain'],
  ['requests from your IP', '<p>Temporarily unavailable for requests from your IP.</p>', 'uncertain'],
  ['requests to our server', '<p>Temporarily unavailable for requests to our server.</p>', 'uncertain'],
  ['requests via the CDN', '<p>Temporarily unavailable for requests via the CDN.</p>', 'uncertain'],
  ['requests over HTTP', '<p>Temporarily unavailable for requests over HTTP.</p>', 'uncertain'],
  ['requests from clients via the API', '<p>Temporarily unavailable for requests from clients via the API.</p>', 'uncertain'],
  // r14：无接口名的模糊补语保留 r13 的资料读法（不新增误停用方向）
  ['requests for this work', '<p>Temporarily unavailable for requests for this work.</p>', 'success'],
  // r15：接口词修饰的是委托对象，不是请求的去向（review-r15 第 1 项回归）
  ['server icon commissions', '<p>Artist profile. Temporarily unavailable for Discord server icon commissions. Existing clients can still contact me.</p>', 'success'],
  ['discord icon commissions control', '<p>Artist profile. Temporarily unavailable for Discord icon commissions. Existing clients can still contact me.</p>', 'success'],
  ['server icon commissions lowercase', '<p>Temporarily unavailable for discord server icon commissions.</p>', 'success'],
  ['server emote commissions', '<p>Temporarily unavailable for server emote commissions.</p>', 'success'],
  ['endpoint illustration commissions', '<p>Temporarily unavailable for endpoint illustration commissions.</p>', 'success'],
  ['server commissions', '<p>Temporarily unavailable for server commissions.</p>', 'success'],
  ['discord server commissions', '<p>Temporarily unavailable for Discord server commissions.</p>', 'success'],
  ['API commissions', '<p>Temporarily unavailable for API commissions.</p>', 'success'],
  ['commissions of server icons', '<p>Temporarily unavailable for commissions of server icons.</p>', 'success'],
  ['ALL CAPS server icon commissions', '<p>TEMPORARILY UNAVAILABLE FOR DISCORD SERVER ICON COMMISSIONS.</p>', 'success'],
  // r15：逗号连接的后一子句不属于前一句的 `for` 补语（review-r15 第 2 项回归）
  ['maintenance, work will be', '<p>Temporarily unavailable for maintenance, work will be completed shortly. Please try again later.</p>', 'uncertain'],
  ['maintenance sentence control', '<p>Temporarily unavailable for maintenance. Work will be completed shortly. Please try again later.</p>', 'uncertain'],
  ['maintenance, commissions resume', '<p>Temporarily unavailable for maintenance, commissions will resume soon.</p>', 'uncertain'],
  ['maintenance, the work resumes', '<p>Temporarily unavailable for maintenance, the work will resume soon.</p>', 'uncertain'],
  ['commissions, work resumes control', '<p>Temporarily unavailable for commissions, work will resume soon.</p>', 'success'],
  ['upgrade, work resumes', '<p>Temporarily unavailable for upgrades, work will be completed shortly.</p>', 'uncertain'],
  ['API requests for this work control', '<p>Temporarily unavailable for API requests for this work. Please try again later.</p>', 'uncertain'],
];

let bad = 0;
for (const [kind, body, expected] of cases) {
  const result = await classifyObservation({
    ok: true,
    status: 200,
    finalUrl: SAVED,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: `<html><head>${TITLE}</head><body>${wrap(body)}</body></html>`,
  }, {
    platform: 'D',
    accountUid: 'db-3',
    baseUrl: 'https://danbooru.donmai.us',
    isHomepage: true,
    homepageUrl: SAVED,
  });
  const ok = result.verdict === expected;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${kind} -> ${result.verdict}/${result.reason} (expected ${expected})`);
}
console.log(`BAD=${bad}`);
process.exitCode = bad ? 1 : 0;
