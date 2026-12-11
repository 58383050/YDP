// CLOSING-32 整改 r17 自查矩阵：保存主页 200 的告示归属（站点接口/维护 vs 账号主人接稿范围）。
// 只走公开分类入口，不触库、不发请求。用法：node artifacts/closing-32/_repro-r17-matrix.mjs
// 两类判据：
//   ① 服务名词是 `for` 补语中心词还是新子句主语——看它后面接什么，不列谓语词表；
//   ② 接口词只有作为修饰区并列块的末词（紧邻名词或与紧邻修饰语并列）时才说明请求去向。
import { classifyObservation } from '../../src/server/account-health/probe-verdict.js';

const SAVED = 'https://danbooru.donmai.us/users/123';
const TITLE = '<title>db-3 - Danbooru</title>';
const wrap = (inner) => `<main><h1>db-3</h1>${inner}</main>`;
const cases = [
  // r17 回归 1：维护告示的谓语在词表外（review-r17 第 1 项）
  ['maintenance, work resumes', '<p>Temporarily unavailable for maintenance, work resumes shortly. Please try again later.</p>', 'uncertain'],
  ['maintenance, work will resume', '<p>Temporarily unavailable for maintenance, work will resume shortly. Please try again later.</p>', 'uncertain'],
  ['maintenance, work resumed', '<p>Temporarily unavailable for maintenance, work resumed shortly.</p>', 'uncertain'],
  ['upgrades, work returns', '<p>Temporarily unavailable for upgrades, work returns shortly.</p>', 'uncertain'],
  ['maintenance, the site will be back', '<p>Temporarily unavailable for maintenance, the site will be back soon.</p>', 'uncertain'],
  ['maintenance, commissions will resume', '<p>Temporarily unavailable for maintenance, commissions will resume soon.</p>', 'uncertain'],
  ['maintenance, the work will resume', '<p>Temporarily unavailable for maintenance, the work will resume soon.</p>', 'uncertain'],
  ['maintenance sentence control', '<p>Temporarily unavailable for maintenance. Work resumes shortly. Please try again later.</p>', 'uncertain'],
  // r17 回归 2：复合修饰语内部的接口词（review-r17 第 2 项）
  ['server icon design requests', '<p>Artist profile. Temporarily unavailable for Discord server icon design requests. Existing clients can still contact me.</p>', 'success'],
  ['icon design requests control', '<p>Artist profile. Temporarily unavailable for Discord icon design requests. Existing clients can still contact me.</p>', 'success'],
  ['server icon design requests no brand', '<p>Temporarily unavailable for server icon design requests.</p>', 'success'],
  ['API icon design requests', '<p>Temporarily unavailable for API icon design requests.</p>', 'success'],
  ['endpoint design requests', '<p>Temporarily unavailable for endpoint design requests.</p>', 'success'],
  // 接口词作为并列块末词：仍是站点接口告示
  ['API requests', '<p>Temporarily unavailable for API requests. Please try again later.</p>', 'uncertain'],
  ['API and browser requests', '<p>Temporarily unavailable for API and browser requests. Please try again later.</p>', 'uncertain'],
  ['browser and API requests', '<p>Temporarily unavailable for browser and API requests.</p>', 'uncertain'],
  ['REST, GraphQL and gRPC requests', '<p>Temporarily unavailable for REST, GraphQL and gRPC requests.</p>', 'uncertain'],
  ['requests to our server', '<p>Temporarily unavailable for requests to our server.</p>', 'uncertain'],
  ['requests from this network', '<p>Temporarily unavailable for requests from this network.</p>', 'uncertain'],
  ['requests from Discord servers', '<p>Temporarily unavailable for requests from Discord servers.</p>', 'uncertain'],
  ['Discord server requests', '<p>Temporarily unavailable for Discord server requests.</p>', 'uncertain'],
  // 并列修饰语的逗号不截断补语（r16 基线）
  ['detailed, full color portrait commissions', '<p>Temporarily unavailable for detailed, full color portrait commissions. Existing clients can still contact me.</p>', 'success'],
  ['detailed, watercolor illustrations and commissions', '<p>Temporarily unavailable for detailed, watercolor illustrations and commissions.</p>', 'success'],
  ['detailed, commission based work', '<p>Temporarily unavailable for detailed, commission based work.</p>', 'success'],
  ['detailed, canvas texture commissions', '<p>Temporarily unavailable for detailed, canvas texture commissions.</p>', 'success'],
  ['commissions, orders and trades', '<p>Temporarily unavailable for commissions, orders and trades.</p>', 'success'],
  ['sketch, line art, and full color commissions', '<p>Temporarily unavailable for sketch, line art, and full color commissions.</p>', 'success'],
  ['commissions, work will resume control', '<p>Temporarily unavailable for commissions, work will resume soon.</p>', 'success'],
  ['portrait requests, work resumes', '<p>Temporarily unavailable for portrait requests, work resumes shortly.</p>', 'success'],
  ['detailed, full color commissions, work will resume', '<p>Temporarily unavailable for detailed, full color commissions, work will resume soon.</p>', 'success'],
  // 接稿范围与站点告示的基线（r13/r14）
  ['for commissions', '<p>Temporarily unavailable for commissions.</p>', 'success'],
  ['custom illustration commissions', '<p>Temporarily unavailable for custom illustration commissions.</p>', 'success'],
  ['to new clients', '<p>Temporarily unavailable to new clients.</p>', 'success'],
  ['while I update', '<p>Currently unavailable while I update my price list.</p>', 'success'],
  ['requests from new clients', '<p>Temporarily unavailable for requests from new clients. Existing clients can still contact me.</p>', 'success'],
  ['PORTRAIT requests', '<p>Artist profile. Temporarily unavailable for PORTRAIT requests.</p>', 'success'],
  ['requests and commissions', '<p>Temporarily unavailable for requests and commissions.</p>', 'success'],
  ['API requests for this work', '<p>Temporarily unavailable for API requests for this work. Please try again later.</p>', 'uncertain'],
  ['bare notice', '<p>Temporarily unavailable.</p>', 'uncertain'],
  ['for maintenance', '<p>Temporarily unavailable for maintenance.</p>', 'uncertain'],
  ['this page', '<p>This page is temporarily unavailable.</p>', 'uncertain'],
  ['discord server icon commissions', '<p>Artist profile. Temporarily unavailable for Discord server icon commissions. Existing clients can still contact me.</p>', 'success'],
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
console.log(`CASES=${cases.length} BAD=${bad}`);
process.exitCode = bad ? 1 : 0;
