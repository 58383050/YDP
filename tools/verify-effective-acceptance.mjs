#!/usr/bin/env node
// 全量有效验收矩阵结构校验入口（不解析语义，不代替 Group 逐条审核）。
// 用法：
//   node tools/verify-effective-acceptance.mjs --effective <effective-acceptance.csv> --coverage <source-coverage.csv>
//   node tools/verify-effective-acceptance.mjs <effective-acceptance.csv> <source-coverage.csv>
//   --ledger <rules.jsonl> 可覆盖默认 ledger/rules.jsonl
// 末行：PASS EFFECTIVE-ACCEPTANCE（仅结构校验） 或 FAIL EFFECTIVE-ACCEPTANCE（N 项）
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadLedgerRecords, validateEffectiveAcceptance } from './lib/effective-acceptance.mjs';

const argv = process.argv.slice(2);
const getArg = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : null;
};
const positional = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
const effectivePath = getArg('--effective') ?? positional[0];
const coveragePath = getArg('--coverage') ?? positional[1];
const ledgerPath = getArg('--ledger') ?? 'ledger/rules.jsonl';

if (!effectivePath || !coveragePath) {
  console.error('usage: node tools/verify-effective-acceptance.mjs --effective <effective-acceptance.csv> --coverage <source-coverage.csv> [--ledger ledger/rules.jsonl]');
  process.exit(2);
}

let effectiveText;
let coverageText;
let ledgerRecords;
try {
  effectiveText = readFileSync(resolve(effectivePath), 'utf8');
  coverageText = readFileSync(resolve(coveragePath), 'utf8');
  ledgerRecords = loadLedgerRecords(resolve(ledgerPath));
} catch (err) {
  console.error(`FAIL 读取输入：${err.message}`);
  process.exit(1);
}

const { problems, checks, stats } = validateEffectiveAcceptance({ effectiveText, coverageText, ledgerRecords });
for (const c of checks) {
  console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.id} ${c.name}${c.detail ? ' — ' + c.detail : ''}`);
}
console.log(`STATS 有效条款 ${stats.effectiveClauses} / 来源覆盖 ${stats.coverageRows} 行 / 原始 ${stats.originalCovered}/1120 / 历史后发 ${stats.postCovered}/19 / 最新裁决 ${stats.latestRulingRows} 行`);
console.log(`STATS 处置 ${JSON.stringify(stats.dispositionCounts)} / 状态 ${JSON.stringify(stats.statusCounts)}`);
if (problems.length) {
  console.log(`FAIL EFFECTIVE-ACCEPTANCE（${problems.length} 项；仅结构校验）`);
  for (const p of problems.slice(0, 40)) console.log(`  - ${p}`);
  if (problems.length > 40) console.log(`  ... 其余 ${problems.length - 40} 项省略`);
  process.exit(1);
}
console.log('PASS EFFECTIVE-ACCEPTANCE（仅结构校验，不代表语义审核或验收通过）');
