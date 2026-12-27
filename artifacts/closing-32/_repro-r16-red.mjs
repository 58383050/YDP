// CLOSING-32 整改 r16 红态复现（一次性诊断，不是产品代码，不被 src/tests 引用）。
// 用法：node artifacts/closing-32/_repro-r16-red.mjs
// 做法：把 page-identity.js 的两处 r16 改动在临时副本里还原成 review-r15.md 所述的旧条件
// （补语在第一个逗号结束；接口词只看两义名词左侧紧邻的一个词），对同一批样本比较旧/新判定，
// 证明 review-r16.md 的两项回归来自这两处改动，而不是别处的连带影响。
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..', '..');
const SOURCE = join(ROOT, 'src', 'server', 'account-health', 'page-identity.js');

const current = readFileSync(SOURCE, 'utf8');
let restored = current
  .replace('[^${CLAUSE_BREAK}]*)`;', '[^${COMPLEMENT_BREAK}]*)`;')
  .replace(
    'const SUBJECTLESS_UNAVAILABLE =',
    'const COMPLEMENT_BREAK = `${CLAUSE_BREAK},`;\nconst SUBJECTLESS_UNAVAILABLE =',
  )
  .replace(
    'if (tokens.slice(0, head).some((word) => INTERFACE_WORDS.has(word))) return true;',
    'if (head > 0 && INTERFACE_WORDS.has(tokens[head - 1])) return true;',
  )
  .replace('const text = clauseComplement(complement);', 'const text = String(complement);');

for (const marker of ['COMPLEMENT_BREAK = `${CLAUSE_BREAK},`', 'head > 0 && INTERFACE_WORDS.has(tokens[head - 1])', 'const text = String(complement);']) {
  if (!restored.includes(marker)) throw new Error(`旧条件未还原：${marker}`);
}
restored = restored
  .replace(
    "'../platform/pixiv-user-verdict.js'",
    JSON.stringify(pathToFileURL(join(ROOT, 'src', 'server', 'platform', 'pixiv-user-verdict.js')).href),
  )
  .replace(
    "'./html-document.js'",
    JSON.stringify(pathToFileURL(join(ROOT, 'src', 'server', 'account-health', 'html-document.js')).href),
  );

const temp = join(tmpdir(), `r16-old-page-identity-${process.pid}.mjs`);
writeFileSync(temp, restored, 'utf8');

const { isNormalHomepage: oldIsNormalHomepage } = await import(pathToFileURL(temp).href);
rmSync(temp, { force: true });

const { isNormalHomepage: newIsNormalHomepage } = await import(pathToFileURL(SOURCE).href);

const doc = (message) => '<html><head><title>db-3 - Danbooru</title></head><body><main><h1>db-3</h1><p>'
  + message + '</p></main></body></html>';

const samples = [
  ['artistCoordinateAdjectives', 'Artist profile. Temporarily unavailable for detailed, full color portrait commissions. '
    + 'Existing clients can still contact me.', true],
  ['artistAdjectivesWithoutCommaControl', 'Artist profile. Temporarily unavailable for detailed full color portrait commissions. '
    + 'Existing clients can still contact me.', true],
  ['siteCoordinatedApiRequests', 'Temporarily unavailable for API and browser requests. Please try again later.', false],
  ['siteApiRequestsControl', 'Temporarily unavailable for API requests. Please try again later.', false],
  ['siteMaintenanceCommaControl', 'Temporarily unavailable for maintenance, work will be completed shortly. '
    + 'Please try again later.', false],
];

let bad = 0;
for (const [kind, message, expected] of samples) {
  const obs = { body: doc(message) };
  const oldVerdict = oldIsNormalHomepage(obs, 'db-3');
  const newVerdict = newIsNormalHomepage(obs, 'db-3');
  const ok = newVerdict === expected;
  if (!ok) bad += 1;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${kind} old=${oldVerdict} new=${newVerdict} expected=${expected}`,
  );
}
console.log(`BAD=${bad}`);
process.exit(bad === 0 ? 0 : 1);
