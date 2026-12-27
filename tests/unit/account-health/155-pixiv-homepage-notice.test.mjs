// 155（G-CAND-155/163，F-12 r19）：P 站主页解析分支（`/users/<uid>`）的身份核验只读
// `meta-preload-data` 与同 UID 的画师接口，读不到用户可见正文。维护页同样返回 200 并保留
// 账号结构，因此可见告示必须先于画师接口判定：有告示即不确定、不恢复，也不发画师接口。
// 用户 2026-12-09 裁决：停用账号的定期探活中，页面只要出现维护/不可用提示一律判不确定。
// 纯函数：注入 fetchGet，不触库、不出网。
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const PIXIV = 'https://www.pixiv.net/users/18026';
const ARTIST_API = 'https://www.pixiv.net/ajax/user/18026?full=1';

function pixivObs(document) {
  return {
    ok: true,
    status: 200,
    finalUrl: PIXIV,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { contentType: 'text/html', requiresLogin: false, retryAfter: '' },
    body: document,
  };
}

const PIXIV_HEAD = '<title>18026 - pixiv</title>'
  + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';

// 真实 Pixiv 主页形态：正常结构证据（按 UID 索引的 preload-data）＋账号标题，正文可带告示。
function pixivHomepage(notice) {
  return pixivObs(`<html><head>${PIXIV_HEAD}</head><body><h1>18026</h1>${notice}</body></html>`);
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
  const expected = {
    platform: 'P',
    accountUid: '18026',
    baseUrl: 'https://www.pixiv.net',
    isHomepage: true,
    homepageUrl: PIXIV,
    fetchGet,
  };
  return { calls, expected };
}

// F-12（审核 r19 缺口 1）：可见维护告示的 P 站主页不得判恢复，画师接口一次都不发。
test('155/F-12 P 站主页的可见维护告示不判恢复且不调用画师接口', async () => {
  const { calls, expected } = pixivAccount();
  const r = await classifyObservation(
    pixivHomepage('<p>Temporarily unavailable for maintenance. Please try again later.</p>'),
    expected,
  );
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
  assert.deepEqual(calls, []);
});

// F-12（审核 r22 回归）：连字符后接空白是排版分隔——`Unavailable- please try again later.`
// 仍是 P 站主页的可见告示，先于画师接口判定，不恢复也不发画师接口。
// F-12（审核 r23）：连字符紧接链接（渲染成连续的 `Unavailable-Retry`）同样先于画师接口判定。
test('155/F-12 P 站主页的连字符分隔告示不判恢复且不调用画师接口', async () => {
  const notices = [
    '<p>Unavailable- please try again later.</p>',
    '<p>This page is unavailable- please try again later.</p>',
    '<p>Unavailable-<a href="#retry">Retry</a></p>',
  ];
  for (const notice of notices) {
    const { calls, expected } = pixivAccount();
    const r = await classifyObservation(pixivHomepage(notice), expected);
    assert.equal(r.verdict, 'uncertain', notice);
    assert.equal(r.reason, 'not_normal_homepage', notice);
    assert.deepEqual(calls, [], notice);
  }
});

// F-12（审核 r20 缺口 1）：省略显式 `<body>` 标签的 P 站主页同样渲染正文——可见维护告示
// 仍先于画师接口判定，不恢复、不发画师接口（真实 Edge 的 `innerText` 与带标签时相同）。
test('155/F-12 省略 <body> 的 P 站主页仍读到维护告示且不调用画师接口', async () => {
  const { calls, expected } = pixivAccount();
  const r = await classifyObservation(
    pixivObs(`<!doctype html>${PIXIV_HEAD}<h1>Maintenance in progress</h1><p>Please try again later.</p>`),
    expected,
  );
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
  assert.deepEqual(calls, []);
});

// F-12（正向对照）：隐藏的告示不参与判定，正常主页照旧经画师接口确认并恢复。
test('155/F-12 P 站主页的不可见告示与正常主页照常恢复', async () => {
  const hidden = pixivAccount();
  const hiddenResult = await classifyObservation(
    pixivHomepage('<p hidden>Temporarily unavailable for maintenance.</p>'),
    hidden.expected,
  );
  assert.equal(hiddenResult.verdict, 'success');
  assert.deepEqual(hidden.calls, [ARTIST_API]);

  const clean = pixivAccount();
  const cleanResult = await classifyObservation(pixivHomepage(''), clean.expected);
  assert.equal(cleanResult.verdict, 'success');
  assert.deepEqual(clean.calls, [ARTIST_API]);
});
