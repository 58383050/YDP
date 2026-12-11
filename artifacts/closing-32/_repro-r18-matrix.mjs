// CLOSING-32 整改 r18 自查矩阵：已保存主页的维护/不可用告示（用户 2026-12-09 裁决：
// 页面只要出现维护/不可用提示一律判不确定，不再抠接稿例外）。只走公开分类入口，
// 不触库、不发请求。用法：node artifacts/closing-32/_repro-r18-matrix.mjs
// 判据：告示只有两族——主语是当前文档，或无主语独立告示；补语（接稿名词、接口词、并列项、
// 客户范围、时段）不参与判定。账号本人作主语的句子仍是资料内容。
import { classifyObservation } from '../../src/server/account-health/probe-verdict.js';

const SAVED = 'https://danbooru.donmai.us/users/123';
const TITLE = '<title>db-3 - Danbooru</title>';
const wrap = (inner) => `<main><h1>db-3</h1>${inner}</main>`;
const cases = [
  // r18 反例 1：维护告示后续提到排队请求（review-r18 第 1 项）
  ['maintenance, queued requests', '<p>Temporarily unavailable for maintenance, work will resume after we process queued requests. Please try again later.</p>', 'uncertain'],
  ['maintenance, clear the queue', '<p>Temporarily unavailable for maintenance, work will resume after we clear the queue. Please try again later.</p>', 'uncertain'],
  ['maintenance, work resumes', '<p>Temporarily unavailable for maintenance, work resumes shortly. Please try again later.</p>', 'uncertain'],
  ['maintenance, work will resume', '<p>Temporarily unavailable for maintenance, work will resume shortly. Please try again later.</p>', 'uncertain'],
  ['maintenance, work resumed', '<p>Temporarily unavailable for maintenance, work resumed shortly.</p>', 'uncertain'],
  ['upgrades, work returns', '<p>Temporarily unavailable for upgrades, work returns shortly.</p>', 'uncertain'],
  ['maintenance, the site will be back', '<p>Temporarily unavailable for maintenance, the site will be back soon.</p>', 'uncertain'],
  ['maintenance, commissions will resume', '<p>Temporarily unavailable for maintenance, commissions will resume soon.</p>', 'uncertain'],
  ['maintenance, the work will resume', '<p>Temporarily unavailable for maintenance, the work will resume soon.</p>', 'uncertain'],
  ['maintenance sentence control', '<p>Temporarily unavailable for maintenance. Work resumes shortly. Please try again later.</p>', 'uncertain'],
  // r18 反例 2：并列告知多个接口暂不可用（唯一接口词在首个逗号前）
  ['API, mobile, and browser requests', '<p>Temporarily unavailable for API, mobile, and browser requests. Please try again later.</p>', 'uncertain'],
  ['API and browser requests', '<p>Temporarily unavailable for API and browser requests. Please try again later.</p>', 'uncertain'],
  ['browser and API requests', '<p>Temporarily unavailable for browser and API requests.</p>', 'uncertain'],
  ['REST, GraphQL and gRPC requests', '<p>Temporarily unavailable for REST, GraphQL and gRPC requests.</p>', 'uncertain'],
  ['API requests', '<p>Temporarily unavailable for API requests. Please try again later.</p>', 'uncertain'],
  ['API requests for this work', '<p>Temporarily unavailable for API requests for this work. Please try again later.</p>', 'uncertain'],
  ['requests to our server', '<p>Temporarily unavailable for requests to our server.</p>', 'uncertain'],
  ['requests from this network', '<p>Temporarily unavailable for requests from this network.</p>', 'uncertain'],
  ['requests from Discord servers', '<p>Temporarily unavailable for requests from Discord servers.</p>', 'uncertain'],
  ['Discord server requests', '<p>Temporarily unavailable for Discord server requests.</p>', 'uncertain'],
  // 接稿措辞不再是例外（r13—r17 曾按资料内容放行，本轮统一判不确定）
  ['for commissions', '<p>Temporarily unavailable for commissions.</p>', 'uncertain'],
  ['custom illustration commissions', '<p>Temporarily unavailable for custom illustration commissions.</p>', 'uncertain'],
  ['detailed, full color portrait commissions', '<p>Temporarily unavailable for detailed, full color portrait commissions. Existing clients can still contact me.</p>', 'uncertain'],
  ['commissions, orders and trades', '<p>Temporarily unavailable for commissions, orders and trades.</p>', 'uncertain'],
  ['sketch, line art, and full color commissions', '<p>Temporarily unavailable for sketch, line art, and full color commissions.</p>', 'uncertain'],
  ['detailed, canvas texture commissions', '<p>Temporarily unavailable for detailed, canvas texture commissions.</p>', 'uncertain'],
  ['to new clients', '<p>Temporarily unavailable to new clients.</p>', 'uncertain'],
  ['while I update', '<p>Currently unavailable while I update my price list.</p>', 'uncertain'],
  ['requests from new clients', '<p>Temporarily unavailable for requests from new clients. Existing clients can still contact me.</p>', 'uncertain'],
  ['PORTRAIT requests', '<p>Artist profile. Temporarily unavailable for PORTRAIT requests.</p>', 'uncertain'],
  ['requests and commissions', '<p>Temporarily unavailable for requests and commissions.</p>', 'uncertain'],
  ['Discord server icon commissions', '<p>Artist profile. Temporarily unavailable for Discord server icon commissions. Existing clients can still contact me.</p>', 'uncertain'],
  ['Discord server icon design requests', '<p>Artist profile. Temporarily unavailable for Discord server icon design requests. Existing clients can still contact me.</p>', 'uncertain'],
  ['API icon design requests', '<p>Temporarily unavailable for API icon design requests.</p>', 'uncertain'],
  ['endpoint design requests', '<p>Temporarily unavailable for endpoint design requests.</p>', 'uncertain'],
  ['portrait requests, work resumes', '<p>Temporarily unavailable for portrait requests, work resumes shortly.</p>', 'uncertain'],
  // 主语是当前文档：照旧判不确定（正向对照）
  ['this page', '<p>This page is temporarily unavailable.</p>', 'uncertain'],
  ['the service', '<p>The service is currently unavailable.</p>', 'uncertain'],
  ['our site', '<p>Our site is temporarily unavailable.</p>', 'uncertain'],
  ['the page you requested', '<p>The page you requested is temporarily unavailable.</p>', 'uncertain'],
  ['this site for API requests', '<p>This site is temporarily unavailable for API requests. Please try again later.</p>', 'uncertain'],
  ['bare notice', '<p>Temporarily unavailable.</p>', 'uncertain'],
  ['for maintenance', '<p>Temporarily unavailable for maintenance.</p>', 'uncertain'],
  ['due to high traffic', '<p>Temporarily unavailable due to high traffic. Please try again later.</p>', 'uncertain'],
  ['until January', '<p>Temporarily unavailable until January.</p>', 'uncertain'],
  ['while we upgrade our servers', '<p>Temporarily unavailable while we upgrade our servers.</p>', 'uncertain'],
  ['access denied', '<p>Access denied</p>', 'uncertain'],
  // 账号本人作主语：仍是资料内容
  ['I am currently unavailable', '<p>Artist profile. I am currently unavailable for commissions.</p>', 'success'],
  ['I am temporarily unavailable', '<p>Artist profile. I am temporarily unavailable for commissions.</p>', 'success'],
  ['the artist is unavailable', '<p>The artist is temporarily unavailable for commissions.</p>', 'success'],
  ['my commission page', '<p>My commission page is temporarily unavailable while I update prices.</p>', 'success'],
  ['available control', '<p>Artist profile. I am available for commissions.</p>', 'success'],
  // 子句边界与不可见内容（r9—r11 基线）
  ['semicolon second clause', '<p>This page shows my work; requests are unavailable until January.</p>', 'success'],
  ['colon second clause', '<p>This page shows my work: requests are unavailable until January.</p>', 'success'],
  ['semicolon my commission page', '<p>This page shows my work; my commission page is temporarily unavailable while I update prices.</p>', 'success'],
  ['hidden notice', '<p hidden>Temporarily unavailable. Please try again later.</p><p>Uploads 42</p>', 'success'],
  ['normal profile control', '<p>Artist profile. Uploads 42 · Comments 7</p>', 'success'],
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
