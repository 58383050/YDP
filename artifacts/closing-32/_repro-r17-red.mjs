// r17 红态复现：把 r16 的两处判据在临时副本里还原（不改产品文件），确认两项回归可归到这两处。
// 用法：node artifacts/closing-32/_repro-r17-red.mjs
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const SRC = resolve(import.meta.dirname, '../../src/server/account-health/page-identity.js');
const TMP = resolve(import.meta.dirname, '../../src/server/account-health/_tmp-r16-page-identity.js');

const R16_PREDICATE = [
  '// r16 原判据：封闭助动词与系动词词表。',
  'const CLAUSE_PREDICATE = new Set([',
  "  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',",
  "  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',",
  "  'has', 'have', 'had', 'do', 'does', 'did',",
  ']);',
  '',
].join('\n');

let text = readFileSync(SRC, 'utf8');
const newClause = "    if (startsNewClause(wordsOf(segments[i]))) return segments.slice(0, i).join(',');";
const oldClause = "    if (wordsOf(segments[i]).some((word) => CLAUSE_PREDICATE.has(word))) {\n"
  + "      return segments.slice(0, i).join(',');\n"
  + '    }';
const newInterface = '    if (INTERFACE_WORDS.has(tokens[i]) && headsModifierChunk(tokens, i, head)) return true;';
const oldInterface = '    if (INTERFACE_WORDS.has(tokens[i])) return true;';

if (!text.includes(newClause) || !text.includes(newInterface)) throw new Error('候选文本未命中');
text = text.replace('// 服务名词是 `for` 补语的中心词还是新子句的主语', `${R16_PREDICATE}// 服务名词是 \`for\` 补语的中心词还是新子句的主语`);
text = text.replace(newClause, oldClause);
text = text.replace(newInterface, oldInterface);
writeFileSync(TMP, text, 'utf8');

const TITLE = '<title>db-3 - Danbooru</title>';
const obs = (inner) => ({
  ok: true,
  status: 200,
  finalUrl: 'https://danbooru.donmai.us/users/123',
  redirectedOffDomain: false,
  errorKind: null,
  headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
  body: `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>${inner}</p></main></body></html>`,
});
const cases = [
  ['siteMaintenanceWorkResumes', 'Temporarily unavailable for maintenance, work resumes shortly. Please try again later.', false],
  ['siteMaintenanceWorkWillResumeControl', 'Temporarily unavailable for maintenance, work will resume shortly. Please try again later.', false],
  ['artistDiscordServerIconDesignRequests', 'Artist profile. Temporarily unavailable for Discord server icon design requests. Existing clients can still contact me.', true],
  ['artistDiscordIconDesignRequestsControl', 'Artist profile. Temporarily unavailable for Discord icon design requests. Existing clients can still contact me.', true],
  ['siteCoordinatedApiRequestsControl', 'Temporarily unavailable for API and browser requests. Please try again later.', false],
];

let bad = 0;
try {
  const { isNormalHomepage } = await import(`file:///${TMP.replace(/\\/g, '/')}`);
  for (const [kind, message, expectedNormal] of cases) {
    const actual = isNormalHomepage(obs(message), 'db-3');
    const ok = actual === expectedNormal;
    if (!ok) bad += 1;
    console.log(`${ok ? 'OK ' : 'BAD'} ${kind} r16正常主页=${actual} 期望=${expectedNormal}`);
  }
} finally {
  unlinkSync(TMP);
}
console.log(`BAD=${bad}`);
process.exitCode = bad === 0 ? 0 : 1;
