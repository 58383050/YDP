// CLOSING-32 整改 r21 自查矩阵：审核 r21 的两个缺口（F-12 正文收集与词尾判断）。
// 只走公开分类入口，不触库、不出网（P 站分支由注入 fetchGet 给出画师接口响应）。
// 用法：node artifacts/closing-32/_repro-r21-matrix.mjs
// 四组：① noscript 文本范围；② 告示词词尾与带连字符账号名（含真实告示对照）；
// ③ r19/r20 现行判据回归；④ P 站主页解析分支（画师接口调用次数）。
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
const headNoscript = (text) => `<!doctype html><html><head><title>db-3 - Danbooru</title>`
  + `<noscript>${text}</noscript></head><body><main><h1>db-3</h1><p>Gallery and profile.</p></main></body></html>`;

// ① noscript 文本范围（审核 r21）：启用脚本时 noscript 内容不渲染，不参与告示判定。
const noscriptCases = [
  ['head noscript notice', headNoscript('Unavailable. Please enable JavaScript.'), 'success'],
  ['head noscript access denied', headNoscript('Access denied'), 'success'],
  ['body noscript notice', '<!doctype html><html><head><title>db-3 - Danbooru</title></head>'
    + '<body><noscript>Unavailable for maintenance.</noscript>'
    + '<main><h1>db-3</h1><p>Gallery and profile.</p></main></body></html>', 'success'],
  ['head without noscript control', '<!doctype html><html><head><title>db-3 - Danbooru</title></head>'
    + '<body><main><h1>db-3</h1><p>Gallery and profile.</p></main></body></html>', 'success'],
  ['same sentence as visible paragraph', '<!doctype html><html><head><title>db-3 - Danbooru</title></head>'
    + '<body><main><h1>db-3</h1><p>Unavailable. Please enable JavaScript.</p></main></body></html>', 'uncertain'],
];

// ② 词尾边界（审核 r20/r21）：账号名前缀不是告示；同一页面的真实告示仍须拦截。
const nameCases = [
  ['name unavailablealice', 'unavailablealice', 'success'],
  ['name unavailable_alice', 'unavailable_alice', 'success'],
  ['name unavailable-alice', 'unavailable-alice', 'success'],
  ['name availablealice control', 'availablealice', 'success'],
];
const hyphenNoticeCases = [
  ['hyphen name + page notice', '<main><h1>unavailable-alice</h1>'
    + '<p>This page is temporarily unavailable.</p></main>', 'uncertain'],
  ['hyphen name + compact notice', '<main><h1>unavailable-alice</h1>'
    + '<p>Unavailable.<a href="#retry">Retry</a></p></main>', 'uncertain'],
];

// ③ r19/r20 现行判据回归：隐式 body 的 404/410 与显式 body 的已保存主页 200。
const notice = '<h1>Maintenance in progress</h1><p>Please try again later.</p>';
const bare = '<p>Unavailable for maintenance.</p>';
const trusted = [
  ['404 implicit body maintenance', 404, `<!doctype html><title>Maintenance</title>${notice}`, 'uncertain'],
  ['410 implicit body bare unavailable', 410, `<!doctype html><title>Danbooru</title>${bare}`, 'uncertain'],
  ['404 implicit body no notice', 404, '<!doctype html><title>Not Found</title><h1>Not Found</h1>', 'still_not_recovered'],
  ['200 saved implicit body notice', 200, `<!doctype html><title>db-3 - Danbooru</title><h1>db-3</h1>${notice}`, 'uncertain'],
];
const regression = [
  ['bare unavailable (r19)', wrap('<main><h1>db-3</h1><p>Unavailable. Please try again later.</p></main>'), 'uncertain'],
  ['compact inline link (r21 control)', wrap('<main><h1>db-3</h1><p>Unavailable.<a href="#retry">Retry</a></p></main>'), 'uncertain'],
  ['this page (r10)', wrap('<main><h1>db-3</h1><p>This page is temporarily unavailable.</p></main>'), 'uncertain'],
  ['access denied (r10)', wrap('<main><h1>db-3</h1><p>Access denied</p></main>'), 'uncertain'],
  ['artist own status', wrap('<main><h1>db-3</h1><p>Artist profile. I am currently unavailable for commissions.</p></main>'), 'success'],
  ['my commission page', wrap('<main><h1>db-3</h1><p>My commission page is temporarily unavailable while I update prices.</p></main>'), 'success'],
  ['hidden notice', wrap('<main><h1>db-3</h1><p hidden>Temporarily unavailable.</p><p>Uploads 42</p></main>'), 'success'],
  ['normal profile control', wrap('<main><h1>db-3</h1><p>Artist profile. Uploads 42 · Comments 7</p></main>'), 'success'],
];

// ④ P 站主页解析分支：noscript 与隐式 body 都不阻断正常主页，告示仍先于画师接口判定。
const PIXIV = 'https://www.pixiv.net/users/18026';
const ARTIST_API = 'https://www.pixiv.net/ajax/user/18026?full=1';
const PIXIV_HEAD = '<title>18026 - pixiv</title>'
  + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';

function pixivObservation(content, implicit, extraHead = '') {
  return {
    ok: true,
    status: 200,
    finalUrl: PIXIV,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { contentType: 'text/html', requiresLogin: false, retryAfter: '' },
    body: implicit
      ? `<!doctype html>${PIXIV_HEAD}${extraHead}${content}`
      : `<html><head>${PIXIV_HEAD}${extraHead}</head><body><h1>18026</h1>${content}</body></html>`,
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

const PIXIV_NOSCRIPT = '<noscript>Unavailable. Please enable JavaScript.</noscript>';
const pixivCases = [
  ['pixiv implicit body maintenance', notice, true, '', 'uncertain', 0],
  ['pixiv explicit body control', notice, false, '', 'uncertain', 0],
  ['pixiv implicit body clean', '<p>Uploads 42</p>', true, '', 'success', 1],
  ['pixiv implicit body hidden notice', '<p hidden>Temporarily unavailable.</p><p>Uploads 42</p>', true, '', 'success', 1],
  ['pixiv head noscript clean', '<p>Uploads 42</p>', true, PIXIV_NOSCRIPT, 'success', 1],
];

let bad = 0;
const check = (kind, actual, expected) => {
  const ok = actual === expected;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${kind} -> ${actual} (expected ${expected})`);
};

for (const [kind, document, expected] of noscriptCases) {
  const result = await classifyObservation(observation({ document }), D_ACCOUNT);
  check(kind, `${result.verdict}/${result.reason}`,
    `${expected}/${expected === 'uncertain' ? 'not_normal_homepage' : 'same_account_homepage'}`);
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
for (const [kind, markup, expected] of hyphenNoticeCases) {
  const document = `<html><title>unavailable-alice - Danbooru</title><body>${markup}</body></html>`;
  const result = await classifyObservation(
    observation({ document }),
    { ...D_ACCOUNT, accountUid: 'unavailable-alice' },
  );
  check(kind, `${result.verdict}/${result.reason}`, `${expected}/not_normal_homepage`);
}
for (const [kind, status, document, expected] of trusted) {
  const result = await classifyObservation(observation({ status, document }), D_ACCOUNT);
  check(kind, `${result.verdict}/${result.reason}`,
    `${expected}/${expected === 'uncertain' ? 'not_normal_homepage' : 'trusted_404_410'}`);
}
for (const [kind, document, expected] of regression) {
  const result = await classifyObservation(observation({ document }), D_ACCOUNT);
  check(kind, `${result.verdict}/${result.reason}`,
    `${expected}/${expected === 'uncertain' ? 'not_normal_homepage' : 'same_account_homepage'}`);
}
for (const [kind, content, implicit, extraHead, expected, apiCalls] of pixivCases) {
  const { calls, expected: account } = pixivAccount();
  const result = await classifyObservation(pixivObservation(content, implicit, extraHead), account);
  const actualCalls = calls.filter((url) => url === ARTIST_API).length;
  const ok = result.verdict === expected && actualCalls === apiCalls;
  if (!ok) bad += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${kind} -> ${result.verdict}/${result.reason} api=${actualCalls} `
    + `(expected ${expected} api=${apiCalls})`);
}

const total = noscriptCases.length + nameCases.length + hyphenNoticeCases.length
  + trusted.length + regression.length + pixivCases.length;
console.log(`CASES=${total} BAD=${bad}`);
process.exitCode = bad ? 1 : 0;
