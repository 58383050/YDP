// CLOSING-32 整改 r19 自查矩阵：审核 r19 的三个缺口（用户 2026-12-09 裁决：停用账号定期探活中，
// 页面只要出现维护/不可用提示一律判不确定）。只走公开分类入口，不触库、不出网（P 站分支由注入
// fetchGet 给出画师接口响应）。用法：node artifacts/closing-32/_repro-r19-matrix.mjs
// 三组：① 200 已保存主页的无时间副词告示；② 可信 404/410 的告示；③ P 站主页解析分支的告示。
import { classifyObservation } from '../../src/server/account-health/probe-verdict.js';

const SAVED = 'https://danbooru.donmai.us/users/123';
const TITLE = '<title>db-3 - Danbooru</title>';
const wrap = (inner) => `<main><h1>db-3</h1>${inner}</main>`;
const D_ACCOUNT = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: 'https://danbooru.donmai.us',
  isHomepage: true,
  homepageUrl: SAVED,
};

function observation({ status = 200, body }) {
  return {
    ok: true,
    status,
    finalUrl: SAVED,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: `<html><head>${TITLE}</head><body>${wrap(body)}</body></html>`,
  };
}

// ① 200 已保存主页：无时间副词的无主语告示（审核 r19 缺口 2）＋ r18 基线回归。
const savedCases = [
  ['bare unavailable', 200, '<p>Unavailable. Please try again later.</p>', 'uncertain'],
  ['bare unavailable compact', 200, '<p>Unavailable</p>', 'uncertain'],
  ['bare unavailable for maintenance', 200, '<p>Unavailable for maintenance.</p>', 'uncertain'],
  ['bare unavailable then retry', 200, '<p>Unavailable. Try again later.</p>', 'uncertain'],
  ['temporarily unavailable (r18 baseline)', 200, '<p>Temporarily unavailable. Please try again later.</p>', 'uncertain'],
  ['maintenance, queued requests (r18)', 200, '<p>Temporarily unavailable for maintenance, work will resume after we process queued requests. Please try again later.</p>', 'uncertain'],
  ['API, mobile, and browser (r18)', 200, '<p>Temporarily unavailable for API, mobile, and browser requests. Please try again later.</p>', 'uncertain'],
  ['this page (r10)', 200, '<p>This page is temporarily unavailable.</p>', 'uncertain'],
  ['access denied (r10)', 200, '<p>Access denied</p>', 'uncertain'],
  ['I am currently unavailable (profile)', 200, '<p>Artist profile. I am currently unavailable for commissions.</p>', 'success'],
  ['my commission page (profile)', 200, '<p>My commission page is temporarily unavailable while I update prices.</p>', 'success'],
  ['semicolon second clause', 200, '<p>This page shows my work; requests are unavailable until January.</p>', 'success'],
  ['hidden notice', 200, '<p hidden>Temporarily unavailable. Please try again later.</p><p>Uploads 42</p>', 'success'],
  ['normal profile control', 200, '<p>Artist profile. Uploads 42 · Comments 7</p>', 'success'],
  // ② 可信 404/410（审核 r19 缺口 3）
  ['404 with maintenance', 404, '<p>Temporarily unavailable for maintenance. Please try again later.</p>', 'uncertain'],
  ['410 with maintenance', 410, '<p>Temporarily unavailable for maintenance. Please try again later.</p>', 'uncertain'],
  ['404 with bare unavailable', 404, '<p>Unavailable. Please try again later.</p>', 'uncertain'],
  ['410 with currently unavailable', 410, '<p>Currently unavailable. Please try again later.</p>', 'uncertain'],
  ['404 without notice', 404, '<p>Page not found</p>', 'still_not_recovered'],
  ['410 without notice', 410, '<p>Page not found</p>', 'still_not_recovered'],
];

// ③ P 站主页解析分支：可见告示先于画师接口判定（审核 r19 缺口 1）。
const PIXIV = 'https://www.pixiv.net/users/18026';
const ARTIST_API = 'https://www.pixiv.net/ajax/user/18026?full=1';

function pixivObservation(notice) {
  return {
    ok: true,
    status: 200,
    finalUrl: PIXIV,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { contentType: 'text/html', requiresLogin: false, retryAfter: '' },
    body: '<html><head><title>18026 - pixiv</title>'
      + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>'
      + `</head><body><h1>18026</h1>${notice}</body></html>`,
  };
}

function pixivAccount() {
  const calls = [];
  const fetchGet = async (url) => {
    calls.push(url);
    return {
      ok: true,
      status: 200,
      errorKind: null,
      headers: { contentType: 'application/json' },
      body: { error: false, body: { userId: 18026 } },
    };
  };
  return {
    calls,
    expected: {
      platform: 'P',
      accountUid: '18026',
      baseUrl: 'https://www.pixiv.net',
      isHomepage: true,
      homepageUrl: PIXIV,
      fetchGet,
    },
  };
}

const pixivCases = [
  ['pixiv visible maintenance', '<p>Temporarily unavailable for maintenance. Please try again later.</p>', 'uncertain', 0],
  ['pixiv visible bare unavailable', '<p>Unavailable. Please try again later.</p>', 'uncertain', 0],
  ['pixiv visible maintenance queued requests', '<p>Temporarily unavailable for maintenance, work will resume after we process queued requests. Please try again later.</p>', 'uncertain', 0],
  ['pixiv hidden maintenance', '<p hidden>Temporarily unavailable for maintenance.</p>', 'success', 1],
  ['pixiv clean homepage', '', 'success', 1],
  ['pixiv artist own status', '<p>Artist profile. I am currently unavailable for commissions.</p>', 'success', 1],
];

let bad = 0;
for (const [kind, status, body, expected] of savedCases) {
  const result = await classifyObservation(observation({ status, body }), D_ACCOUNT);
  const ok = result.verdict === expected;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${kind} -> ${result.verdict}/${result.reason} (expected ${expected})`);
}
for (const [kind, notice, expected, apiCalls] of pixivCases) {
  const { calls, expected: account } = pixivAccount();
  const result = await classifyObservation(pixivObservation(notice), account);
  const actualCalls = calls.filter((url) => url === ARTIST_API).length;
  const ok = result.verdict === expected && actualCalls === apiCalls;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${kind} -> ${result.verdict}/${result.reason} api=${actualCalls} `
    + `(expected ${expected} api=${apiCalls})`);
}
console.log(`CASES=${savedCases.length + pixivCases.length} BAD=${bad}`);
process.exitCode = bad ? 1 : 0;
