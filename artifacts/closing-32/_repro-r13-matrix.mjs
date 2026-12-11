// CLOSING-32 整改 r13 自查矩阵：保存主页 200 的告示分类（接稿范围 vs 页面/接口告示）。
// 用例数据只走公开分类入口，不触库、不发请求。用法：node artifacts/closing-32/_repro-r13-matrix.mjs
import { classifyObservation } from '../../src/server/account-health/probe-verdict.js';

const SAVED = 'https://danbooru.donmai.us/users/123';
const TITLE = '<title>db-3 - Danbooru</title>';
const wrap = (inner) => `<main><h1>db-3</h1>${inner}</main>`;
const cases = [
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
