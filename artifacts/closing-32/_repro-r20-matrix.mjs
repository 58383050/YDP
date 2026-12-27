// CLOSING-32 整改 r20 自查矩阵：审核 r20 的两个缺口（用户 2026-12-09 裁决：停用账号定期探活中，
// 页面只要出现维护/不可用提示一律判不确定）。只走公开分类入口，不触库、不出网（P 站分支由注入
// fetchGet 给出画师接口响应）。用法：node artifacts/closing-32/_repro-r20-matrix.mjs
// 四组：① 省略显式 <body> 的可信 404/410；② 省略显式 <body> 的 P 站主页；
// ③ 告示词词尾边界与以告示词开头的账号名；④ r19 现行判据回归（显式 body）。
import { classifyObservation } from '../../src/server/account-health/probe-verdict.js';

const SAVED = 'https://danbooru.donmai.us/users/123';
const D_ACCOUNT = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: 'https://danbooru.donmai.us',
  isHomepage: true,
  homepageUrl: SAVED,
};

function observation({ status = 200, document }) {
  return {
    ok: true,
    status,
    finalUrl: SAVED,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: document,
  };
}

const wrap = (inner) => `<html><head><title>db-3 - Danbooru</title></head><body>${inner}</body></html>`;
const notice = '<h1>Maintenance in progress</h1><p>Please try again later.</p>';
const bare = '<p>Unavailable for maintenance.</p>';

// ① 省略显式 <body>：标题中立，告示只在正文里（审核 r20 缺口 1）。
const implicitSaved = [
  ['404 implicit body maintenance', 404, `<!doctype html><title>Maintenance</title>${notice}`, 'uncertain'],
  ['410 implicit body bare unavailable', 410, `<!doctype html><title>Danbooru</title>${bare}`, 'uncertain'],
  ['404 explicit body control', 404, `<!doctype html><title>Maintenance</title><body>${notice}</body>`, 'uncertain'],
  ['404 implicit body no notice', 404, '<!doctype html><title>Not Found</title><h1>Not Found</h1>', 'still_not_recovered'],
  ['200 saved implicit body notice', 200, `<!doctype html><title>db-3 - Danbooru</title><h1>db-3</h1>${notice}`, 'uncertain'],
];

// ③ 告示词词尾边界（审核 r20 缺口 2）：以告示词开头的账号名是更长标识的前缀。
const nameCases = [
  ['name unavailablealice', 'unavailablealice', 'success'],
  ['name unavailable_alice', 'unavailable_alice', 'success'],
  ['name availablealice control', 'availablealice', 'success'],
];

// ④ r19 现行判据回归：显式 body 的已保存主页 200。
const regression = [
  ['bare unavailable (r19)', wrap('<main><h1>db-3</h1><p>Unavailable. Please try again later.</p></main>'), 'uncertain'],
  ['this page (r10)', wrap('<main><h1>db-3</h1><p>This page is temporarily unavailable.</p></main>'), 'uncertain'],
  ['access denied (r10)', wrap('<main><h1>db-3</h1><p>Access denied</p></main>'), 'uncertain'],
  ['artist own status', wrap('<main><h1>db-3</h1><p>Artist profile. I am currently unavailable for commissions.</p></main>'), 'success'],
  ['my commission page', wrap('<main><h1>db-3</h1><p>My commission page is temporarily unavailable while I update prices.</p></main>'), 'success'],
  ['hidden notice', wrap('<main><h1>db-3</h1><p hidden>Temporarily unavailable.</p><p>Uploads 42</p></main>'), 'success'],
  ['normal profile control', wrap('<main><h1>db-3</h1><p>Artist profile. Uploads 42 · Comments 7</p></main>'), 'success'],
];

// ② P 站主页解析分支：省略 <body> 时告示仍先于画师接口判定。
const PIXIV = 'https://www.pixiv.net/users/18026';
const ARTIST_API = 'https://www.pixiv.net/ajax/user/18026?full=1';
const PIXIV_HEAD = '<title>18026 - pixiv</title>'
  + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';

function pixivObservation(content, implicit) {
  return {
    ok: true,
    status: 200,
    finalUrl: PIXIV,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { contentType: 'text/html', requiresLogin: false, retryAfter: '' },
    body: implicit
      ? `<!doctype html>${PIXIV_HEAD}${content}`
      : `<html><head>${PIXIV_HEAD}</head><body><h1>18026</h1>${content}</body></html>`,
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
  ['pixiv implicit body maintenance', notice, true, 'uncertain', 0],
  ['pixiv explicit body control', notice, false, 'uncertain', 0],
  ['pixiv implicit body clean', '<p>Uploads 42</p>', true, 'success', 1],
  ['pixiv implicit body hidden notice', '<p hidden>Temporarily unavailable.</p><p>Uploads 42</p>', true, 'success', 1],
];

let bad = 0;
const check = (kind, actual, expected) => {
  const ok = actual === expected;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${kind} -> ${actual} (expected ${expected})`);
};

for (const [kind, status, document, expected] of implicitSaved) {
  const result = await classifyObservation(observation({ status, document }), D_ACCOUNT);
  check(kind, `${result.verdict}/${result.reason}`, `${expected}/${expected === 'uncertain' ? 'not_normal_homepage' : 'trusted_404_410'}`);
}
for (const [kind, accountUid, expected] of nameCases) {
  const document = `<html><title>${accountUid} - Danbooru</title>`
    + `<body><h1>${accountUid}</h1><p>Gallery and profile.</p></body></html>`;
  const result = await classifyObservation(
    observation({ document, accountUid }),
    { ...D_ACCOUNT, accountUid },
  );
  check(kind, result.verdict, expected);
}
for (const [kind, document, expected] of regression) {
  const result = await classifyObservation(observation({ document }), D_ACCOUNT);
  check(kind, result.verdict, expected);
}
for (const [kind, content, implicit, expected, apiCalls] of pixivCases) {
  const { calls, expected: account } = pixivAccount();
  const result = await classifyObservation(pixivObservation(content, implicit), account);
  const actualCalls = calls.filter((url) => url === ARTIST_API).length;
  const ok = result.verdict === expected && actualCalls === apiCalls;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${kind} -> ${result.verdict}/${result.reason} api=${actualCalls} `
    + `(expected ${expected} api=${apiCalls})`);
}

console.log(`CASES=${implicitSaved.length + nameCases.length + regression.length + pixivCases.length} BAD=${bad}`);
process.exitCode = bad ? 1 : 0;
