// CLOSING-32 整改 r22：词尾判据的差分复现（同一模块，只切换词尾常量）。
// 用法：node artifacts/closing-32/_repro-r22-wordend.mjs
// 现行源码在内存中把 `\b(?!-\w)` 还原为 r21 的 `\b(?!-)`，两份模块对同样本各判一次：
// r21 词尾漏掉的连字符分隔告示，r22 词尾必须拦下；账号名与紧凑告示两侧都不变。
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { hasPageNotice as current } from '../../src/server/account-health/page-notice.js';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SOURCE = path.join(ROOT, 'src/server/account-health/page-notice.js');
const source = fs.readFileSync(SOURCE, 'utf8');
const CURRENT_RULE = "const UNAVAILABLE_WORD_END = '\\\\b(?!-\\\\w)';";
const R21_RULE = "const UNAVAILABLE_WORD_END = '\\\\b(?!-)';";
if (source.split(CURRENT_RULE).length !== 2) {
  throw new Error(`词尾常量不在预期形态：${CURRENT_RULE}`);
}
const patched = source
  .replace(CURRENT_RULE, R21_RULE)
  .replace("from './html-document.js'", `from '${pathToFileURL(path.join(ROOT, 'src/server/account-health/html-document.js')).href}'`);
const r21 = await import(`data:text/javascript;base64,${Buffer.from(patched, 'utf8').toString('base64')}`);

const CASES = [
  ['Unavailable- please try again later.', true],
  ['This page is unavailable- please try again later.', true],
  ['Temporarily unavailable- please try again later.', true],
  ['Unavailable-', true],
  ['Unavailable - please try again later.', true],
  ['Unavailable. Please try again later.', true],
  ['unavailable-alice', false],
  ['unavailable_alice', false],
  ['unavailablealice', false],
];

let bad = 0;
console.log('sample | r21 | r22 | expected');
for (const [text, expected] of CASES) {
  const obs = { body: `<p>${text}</p>` };
  const before = r21.hasPageNotice(obs);
  const after = current(obs);
  const ok = after === expected;
  if (!ok) bad += 1;
  console.log(`${JSON.stringify(text)} | ${before} | ${after} | ${expected} ${ok ? 'OK' : 'BAD'}`);
}
console.log(`CASES=${CASES.length} BAD=${bad}`);
process.exitCode = bad === 0 ? 0 : 1;
