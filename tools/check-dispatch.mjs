#!/usr/bin/env node
// 派单五项原文机检：单一来源 = AGENTS.md「最高要求」段，派单必须逐字含全文。
// 用法：
//   node tools/check-dispatch.mjs --emit [out.md]    输出可直接拼进派单的头（给路径则写文件）
//   node tools/check-dispatch.mjs --scope-emit --batch B05 --seq 675-689 --mutate 'src/x/**'
//                                                    产出可粘贴范围块（主控不必记格式，R7）
//   node tools/check-dispatch.mjs <派单.md> [...]     逐行核对，缺行即 FAIL 退出 1
//   node tools/check-dispatch.mjs --strict <派单.md>  五项 + 范围块三判 + 非引用行改法词（R1/R2/R4）
// 只做结构比对，不解析散文含义（守 2026-11-03 裁定）。
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { requiredLines, dispatchHead, normLines } from './lib/highest.mjs';
import { ROOT, deriveSeq, emitScope, hasScope, judgeScope, parseScope } from './lib/scope.mjs';

const APPROVAL_RECORDS = [
  'artifacts/B10/m3/shared-routes-change-declaration.md',
  'artifacts/B02/refresh-account-uid/shared-login-change-declaration.md',
  'artifacts/B10/m3/shared-login-change-declaration.md',
  'artifacts/B10/m3/exit-chain-remediation-declaration.md',
  'artifacts/B10/m3/ui-change-declaration.md',
  'artifacts/B10/m3/settings-remediation-declaration.md',
  'artifacts/B10/m3/settings-commit-boundary-declaration.md',
  'artifacts/B10/m3/baseline-sse-declaration.md',
  'artifacts/B10/m3/baseline-name-event-declaration.md',
];

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('usage: check-dispatch.mjs --emit | --scope-emit | <file...> | --strict <file...>');
  process.exit(2);
}
if (args[0] === '--emit') {
  const body = dispatchHead();
  if (args[1]) writeFileSync(args[1], body, 'utf8');
  else process.stdout.write(body);
  process.exit(0);
}

if (args[0] === '--scope-emit') {
  const get = (n) => {
    const i = args.indexOf(n);
    return i >= 0 ? args[i + 1] : null;
  };
  const batch = get('--batch');
  let seq = (get('--seq') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const mutate = (get('--mutate') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!batch || mutate.length === 0) {
    console.error('usage: check-dispatch.mjs --scope-emit --batch B05 --mutate "src/server/similarity/**" [--seq 675-689,751]');
    process.exit(2);
  }
  // 不给 --seq 时从 MUTATE 路径的用例反推，主控不必记 seq 清单（R7）。
  // 纯基建单（MUTATE 全在批外公共面）没有 seq 可推，产出空 SEQ= 即可；判定见 judgeScope。
  if (seq.length === 0) seq = deriveSeq(batch, mutate);
  process.stdout.write(emitScope({ batch, seq, mutate }) + '\n');
  process.exit(0);
}

// 非引用行、非五项头的「改法词」扫描（R1）。`>` 开头为引用区，整行豁免（R2）。
const METHOD_WORDS = [
  '改为', '改成', '改作', '删掉', '请删除', '请新增', '应改为', '需改为',
  '重命名为', '重构为', '替换为', '抽成', '拆成',
];
// 时间行豁免：派单头部记录时刻（`2026-11-22 20:18:10` 之类）不判改法词。
// 只豁免「整行除时间戳与标签外没有别的内容」的行，防止把改法词塞进带日期的句子里蒙混。
const TIME_STAMP = /\d{4}[-/]\d{1,2}[-/]\d{1,2}([ T]\d{1,2}:\d{2}(:\d{2})?)?/;
const isTimeLine = (line) => {
  if (!TIME_STAMP.test(line)) return false;
  const rest = line.replace(TIME_STAMP, '').replace(/(时间|time|日期|date)/gi, '');
  return !/[\p{L}\p{Script=Han}]/u.test(rest);
};

function strictScan(file, text, reqKeys) {
  const lines = text.split(/\r?\n/);
  const headEnd = lines.findIndex((l) => l.startsWith('功能完整与第 2—5 项并列'));
  const headStart = lines.findIndex((l) => l.startsWith('1. **功能完整**'));
  const problems = [];
  lines.forEach((line, i) => {
    const n = i + 1;
    if (line.trimStart().startsWith('>')) return; // 引用区豁免
    if (headStart >= 0 && headEnd >= headStart && i >= headStart && i <= headEnd) return; // 五项头豁免
    if (reqKeys.has(normLines(line))) return; // 五项原文行（若五项头不在文件顶部）
    if (isTimeLine(line)) return; // 纯时间行豁免
    for (const w of METHOD_WORDS) {
      if (line.includes(w)) problems.push(`${file}:${n} 改法词「${w}」：${line.trim().slice(0, 90)}`);
    }
  });
  return problems;
}

const req = requiredLines().map((l) => ({ line: l, key: normLines(l) }));
const reqKeys = new Set(req.map((r) => r.key));
const strict = args[0] === '--strict';
const files = strict ? args.slice(1) : args;
let bad = 0;
for (const file of files) {
  const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const got = normLines(text);
  const miss = req.filter((r) => !got.includes(r.key));
  if (miss.length === 0) {
    console.log(strict ? `PASS ${file} five-lines=${req.length}` : `OK ${file} (${req.length} lines)`);
  } else {
    bad += 1;
    console.log(`FAIL ${file} missing ${miss.length}/${req.length}`);
    for (const m of miss) console.log(`  - ${m.line.slice(0, 70).replace(/\s+/g, ' ')}…`);
  }
  if (!strict) continue;

  const scope = parseScope(text);
  const scopeOn = hasScope(text);
  if (!scopeOn) {
    bad += 1;
    console.log(`FAIL ${file} 缺范围块（BATCH=／SEQ=／MUTATE=），无块即拒`);
  } else {
    const lines = text.split(/\r?\n/);
    const approvals = APPROVAL_RECORDS
      .filter((record) => lines.includes(`APPROVAL=${record}`))
      .map((record) => ({ ...parseScope(readFileSync(resolve(ROOT, record), 'utf8')), record }));
    const { problems, usedApprovals } = judgeScope(scope, approvals);
    if (problems.length === 0) {
      console.log(`PASS ${file} scope BATCH=${scope.BATCH} SEQ=${scope.SEQ.join(',')} MUTATE=${scope.MUTATE.length} 条`);
      for (const { path, record } of usedApprovals) {
        console.log(`PASS ${file} approval ${path} — ${record}`);
      }
    } else {
      bad += 1;
      console.log(`FAIL ${file} scope ${problems.length} 条`);
      for (const p of problems) console.log(`  - ${p}`);
    }
  }

  const hits = strictScan(file, text, reqKeys);
  if (hits.length === 0) {
    console.log(`PASS ${file} method-words=0`);
  } else {
    bad += 1;
    console.log(`FAIL ${file} 改法词 ${hits.length} 处`);
    for (const h of hits) console.log(`  - ${h}`);
  }
}
process.exit(bad === 0 ? 0 : 1);
