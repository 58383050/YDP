// 155/152（G-CAND-155/159，F-12 r19）：可信 404/410 的正文带维护/不可用告示时仍是页面级
// 告示——不推进正式档位、不记可信故障，保持不确定与安全复检；无告示的可信 404 照旧结算。
// 用户 2026-12-09 裁决：停用账号的定期探活中，页面只要出现维护/不可用提示一律判不确定。
// 纯函数：不触库、不发请求。
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const SAVED = 'https://danbooru.donmai.us/users/123';
const ACCOUNT = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: 'https://danbooru.donmai.us',
  isHomepage: true,
  homepageUrl: SAVED,
};

function documentObs(document, status) {
  return {
    ok: true,
    status,
    finalUrl: SAVED,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', requiresLogin: false, contentType: 'text/html' },
    body: document,
  };
}

function gone(body, status = 404) {
  return documentObs(`<html><head><title>Danbooru</title></head><body>${body}</body></html>`, status);
}

// F-12（审核 r19 缺口 3）：可信 404/410 的正文有维护或不可用告示时保持不确定。
test('155/F-12 带维护告示的可信 404/410 保持不确定', async () => {
  const cases = {
    maintenance404: [404, '<p>Temporarily unavailable for maintenance. Please try again later.</p>'],
    maintenance410: [410, '<p>Temporarily unavailable for maintenance. Please try again later.</p>'],
    unavailable404: [404, '<p>Unavailable. Please try again later.</p>'],
    unavailable410: [410, '<p>Currently unavailable. Please try again later.</p>'],
    // 审核 r22 回归：连字符后接空白是排版分隔，不是账号标识延续。
    dashSpace404: [404, '<p>Unavailable- please try again later.</p>'],
    dashSpace410: [410, '<p>This page is unavailable- please try again later.</p>'],
    // 审核 r23：连字符紧接链接或紧接重试文案同样是可见告示，不得落到可信 404 结算。
    tightLink404: [404, '<p>Unavailable-<a href="#retry">Retry</a></p>'],
    tightCopy410: [410, '<p>This page is unavailable-please try again later.</p>'],
  };
  for (const [kind, [status, body]] of Object.entries(cases)) {
    const r = await classifyObservation(gone(body, status), ACCOUNT);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r20 缺口 1）：省略显式 `<body>` 标签时，浏览器仍按隐式 body 规则渲染其后的正文
//（真实 Edge 的 `innerText` 与带标签时相同）。告示只在正文里、标题中立，缺标签不得让告示消失；
// 无告示的隐式正文照旧结算为「仍未恢复」。
test('155/F-12 省略 <body> 标签的可信 404/410 仍读到维护告示', async () => {
  const cases = {
    implicitBodyMaintenance404: [404, '<!doctype html><title>Maintenance</title>'
      + '<h1>Maintenance in progress</h1><p>Please try again later.</p>', 'uncertain'],
    implicitBodyUnavailable410: [410, '<!doctype html><title>Danbooru</title>'
      + '<p>Unavailable for maintenance.</p>', 'uncertain'],
    implicitBodyNoNotice404: [404, '<!doctype html><title>Not Found</title><h1>Not Found</h1>',
      'still_not_recovered'],
  };
  for (const [kind, [status, document, expected]] of Object.entries(cases)) {
    const r = await classifyObservation(documentObs(document, status), ACCOUNT);
    assert.equal(r.verdict, expected, kind);
    if (expected === 'uncertain') assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// 正向对照：无告示的可信 404/410 仍沿原规则结算为「仍未恢复」。
test('155/F-12 无告示的可信 404/410 仍判仍未恢复', async () => {
  for (const status of [404, 410]) {
    const r = await classifyObservation(gone('<p>Page not found</p>', status), ACCOUNT);
    assert.equal(r.verdict, 'still_not_recovered', String(status));
    assert.equal(r.reason, 'trusted_404_410', String(status));
  }
});
