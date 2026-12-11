// r11 P 站直接消费链对照：review-r11.md §「P 站直接消费链回归」的同一手法，适配 r11 的文件边界。
// 字符引用解码已从 page-identity.js 移到 html-document.js（同一职责的 HTML 文档模型），
// 故对照点改为 html-document.js 的 `decodeEntities`：候选（当前实现）与上一版（r10 的
// 有限解码表达式）都经真实导出的 `confirmHomepageIdentity`，只注入本地接口回执。
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const identityPath = resolve('src/server/account-health/page-identity.js');
const docPath = resolve('src/server/account-health/html-document.js');
const platform = pathToFileURL(resolve('src/server/platform/pixiv-user-verdict.js')).href;

const identitySrc = readFileSync(identityPath, 'utf8');
const docSrc = readFileSync(docPath, 'utf8');

// r10 的解码表达式（大小写不敏感的有限命名引用表，不登记 NonBreakingSpace 等空白别名）。
const oldDecoder = String.raw`export function decodeEntities(text) {
  const entities = {
    '&quot;': '"', '&#34;': '"', '&#x22;': '"', '&apos;': "'", '&#39;': "'", '&#x27;': "'",
    '&lt;': '<', '&gt;': '>', '&amp;': '&',
  };
  return text.replace(/&(?:quot|#34|#x22|apos|#39|#x27|lt|gt|amp);/gi, (token) => entities[token.toLowerCase()] ?? token);
}`;

const patchedDoc = docSrc.replace(/export function decodeEntities\(text\) \{[\s\S]*?\r?\n\}/, oldDecoder);
assert.notEqual(patchedDoc, docSrc, 'html-document.js 的 decodeEntities 未命中');
const docUrl = `data:text/javascript;base64,${Buffer.from(patchedDoc).toString('base64')}`;
const patchedIdentity = identitySrc
  .replace("'./html-document.js'", `'${docUrl}'`)
  .replace("'../platform/pixiv-user-verdict.js'", `'${platform}'`);
assert.notEqual(patchedIdentity, identitySrc, 'page-identity.js 的 import 未命中');
const previous = await import(`data:text/javascript;base64,${Buffer.from(patchedIdentity).toString('base64')}`);
const candidate = await import(pathToFileURL(identityPath).href);

const markup = '<html><body><meta name="preload-data" content=\'{&QUOT;user&QUOT;:{&QUOT;18026&QUOT;:{&QUOT;userId&QUOT;:&QUOT;18026&QUOT;}}}\'></body></html>';
const cases = [
  ['upperNamedQuot', markup],
  ['lowerNamedQuot', markup.replaceAll('&QUOT;', '&quot;')],
  ['numericQuot', markup.replaceAll('&QUOT;', '&#34;')],
  ['unclosedSvg', '<html><body><svg><meta name="preload-data" content=\'{&QUOT;user&QUOT;:{&QUOT;18026&QUOT;:{&QUOT;userId&QUOT;:&QUOT;18026&QUOT;}}}\'></body></html>'],
];

let bad = 0;
for (const [kind, body] of cases) {
  for (const [name, mod] of [['candidate', candidate], ['previousDecoder', previous]]) {
    let returned = 0;
    const value = await mod.confirmHomepageIdentity({ body }, { origin: 'https://www.pixiv.net', uid: '18026' }, () => {
      returned += 1;
      return { ok: true, status: 200, body: { error: false, body: { userId: 18026 } } };
    });
    const wantConfirmed = kind !== 'unclosedSvg';
    const ok = value.urlConfirmed === wantConfirmed && returned === (wantConfirmed ? 1 : 0);
    if (!ok) bad += 1;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${kind.padEnd(16)} ${name.padEnd(15)} `
      + `confirmed=${value.urlConfirmed} lookup=${returned}`);
  }
}
console.log(`bad=${bad}/${cases.length * 2}`);
process.exit(bad === 0 ? 0 : 1);
