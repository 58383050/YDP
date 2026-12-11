// 155/163（G-CAND-155、163、165，F-12 审核 r21）：页面告示只取用户可见文本。
// `<noscript>` 在启用脚本的解析里是原始文本且不渲染：`<head>` 内的 noscript 永不渲染，
// `<body>` 内的 noscript 在启用脚本时同样不渲染。实测启用 JavaScript 的 Edge 读取
// `document.body.innerText` 为 `db-3\n\nGallery and profile.`，head 与 body 两处 noscript
// 文本都不在其中。同一句进入正文可见段落仍是页面告示（对照）。
// 纯函数：不触库、不发请求。
import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleText } from '../../../src/server/account-health/html-document.js';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const SAVED_URL = 'https://danbooru.donmai.us/users/123';
const ACCOUNT = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: 'https://danbooru.donmai.us',
  isHomepage: true,
  homepageUrl: SAVED_URL,
};

function savedDocument(document) {
  return {
    ok: true,
    status: 200,
    finalUrl: SAVED_URL,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: document,
  };
}

const PROFILE = '<main><h1>db-3</h1><p>Gallery and profile.</p></main>';

// F-12（审核 r21 反例）：`<head><noscript>` 里的告示句不进入可见正文——正常主页照旧恢复。
// 同一句作为正文段落（下一条用例）仍是告示，证明本修复只缩小文本范围，没有放宽告示判据。
test('155/F-12 noscript 内的告示句不是用户可见正文', async () => {
  const pages = {
    headNoscript: '<!doctype html><html><head><title>db-3 - Danbooru</title>'
      + '<noscript>Unavailable. Please enable JavaScript.</noscript></head>'
      + `<body>${PROFILE}</body></html>`,
    headWithoutNoscriptControl: '<!doctype html><html><head><title>db-3 - Danbooru</title></head>'
      + `<body>${PROFILE}</body></html>`,
    bodyNoscript: '<!doctype html><html><head><title>db-3 - Danbooru</title></head>'
      + `<body><noscript>Unavailable for maintenance.</noscript>${PROFILE}</body></html>`,
  };
  for (const [kind, document] of Object.entries(pages)) {
    assert.equal(visibleText(document).includes('Unavailable'), false, kind);
    const r = await classifyObservation(savedDocument(document), ACCOUNT);
    assert.equal(r.verdict, 'success', kind);
  }
});

test('155/F-12 同一句作为正文可见段落仍是页面告示', async () => {
  const document = '<!doctype html><html><head><title>db-3 - Danbooru</title></head>'
    + '<body><main><h1>db-3</h1><p>Unavailable. Please enable JavaScript.</p></main></body></html>';
  const r = await classifyObservation(savedDocument(document), ACCOUNT);
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});
