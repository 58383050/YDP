#!/usr/bin/env node
// 批次解锁闸：13 卷每一卷都必须有「同轮次的一审与二审报告」，且两份都通过结构机检、结论都 PASS。
// 用法：
//   node tools/check-review-gate.mjs --batch B06 [--dir artifacts/B06/review]
// 判定逻辑复用 tools/lib/check-report.mjs（与 check-checklist.mjs 同一套，不另写一份）。
// 注：本闸只回答「该批是否可以解锁」，不回答方案对不对——方案对不对由两席在报告里判。
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { ROOT } from './lib/highest.mjs';
import { inspect } from './lib/check-report.mjs';

const argv = process.argv.slice(2);
const getArg = (n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : null;
};
const batch = getArg('--batch');
if (!batch) {
  console.error('usage: node tools/check-review-gate.mjs --batch B06 [--dir <report dir>]');
  process.exit(2);
}
const dirRel = getArg('--dir') ?? `artifacts/${batch}/review`;
const dir = resolve(ROOT, dirRel);
const firstChecklist = resolve(ROOT, `artifacts/${batch}/review-checklist-part01.json`);
if (!existsSync(firstChecklist)) {
  console.error(`FAIL missing ${firstChecklist}（先跑 build-review-checklist.mjs）`);
  process.exit(1);
}
const total = JSON.parse(readFileSync(firstChecklist, 'utf8')).parts;

// 方案指纹：报告首行转录的 PLAN_SHA 必须等于当前方案字节，否则视为「审旧稿、改新稿」。
const planRel = getArg('--plan') ?? `artifacts/${batch}/plan.md`;
const planAbs = resolve(ROOT, planRel);
if (!existsSync(planAbs)) {
  console.error(`FAIL missing ${planRel}`);
  process.exit(1);
}
const planSha = createHash('sha256').update(readFileSync(planAbs)).digest('hex');
const shaOf = (p) => (readFileSync(p, 'utf8').match(/PLAN_SHA=([0-9a-f]{64})/) ?? [])[1] ?? null;

const problems = [];
const lines = [];
if (!existsSync(dir)) {
  console.log(`FAIL GATE ${batch} 报告目录不存在：${dirRel}`);
  process.exit(1);
}
const names = readdirSync(dir);
const pick = (part, side) => {
  const re = new RegExp(`^${batch}-part${part}-${side}-r(\\d+)\\.md$`);
  const hits = names.map((n) => ({ n, m: n.match(re) })).filter((x) => x.m).map((x) => ({ name: x.n, r: Number(x.m[1]) }));
  hits.sort((a, b) => b.r - a.r);
  return hits[0] ?? null;
};

let lastR = null;
for (let i = 1; i <= total; i += 1) {
  const part = String(i).padStart(2, '0');
  const cj = resolve(ROOT, `artifacts/${batch}/review-checklist-part${part}.json`);
  if (!existsSync(cj)) {
    problems.push(`part${part} 缺清单 json`);
    continue;
  }
  const f = pick(part, 'first');
  const s = pick(part, 'second');
  if (!f) problems.push(`part${part} 缺一审报告`);
  if (!s) problems.push(`part${part} 缺二审报告`);
  if (!f || !s) continue;
  if (f.r !== s.r) {
    problems.push(`part${part} 轮次不齐：一审 r${f.r} / 二审 r${s.r}`);
    continue;
  }
  const rf = inspect(resolve(dir, f.name), { report: true, jsonPath: cj });
  const rs = inspect(resolve(dir, s.name), { report: true, jsonPath: cj });
  for (const p of rf.problems) problems.push(`part${part} 一审 r${f.r}：${p}`);
  for (const p of rs.problems) problems.push(`part${part} 二审 r${s.r}：${p}`);
  if (rf.ok && !/^PASS/.test(rf.concl)) problems.push(`part${part} 一审结论 ${rf.concl || '缺失'}，须 PASS 才解锁`);
  if (rs.ok && !/^PASS/.test(rs.concl)) problems.push(`part${part} 二审结论 ${rs.concl || '缺失'}，须 PASS 才解锁`);
  for (const [side, rec] of [['一审', f], ['二审', s]]) {
    const got = shaOf(resolve(dir, rec.name));
    if (got === null) problems.push(`part${part} ${side} r${rec.r} 缺 PLAN_SHA 行`);
    else if (got !== planSha) problems.push(`part${part} ${side} r${rec.r} 方案指纹不符（报告 ${got.slice(0, 12)}… / 当前 ${planSha.slice(0, 12)}…）`);
  }
  lines.push(`part${part}\tr${f.r}\tfirst=${rf.concl || '—'}\tsecond=${rs.concl || '—'}\t未排除=${rf.counts?.notExcluded ?? '—'}/${rs.counts?.notExcluded ?? '—'}`);
  if (lastR != null && lastR !== f.r) problems.push(`各卷轮次不一致：part${part} 为 r${f.r}，前卷 r${lastR}`);
  lastR = f.r;
}

for (const l of lines) console.log(l);
if (problems.length > 0) {
  console.log(`FAIL GATE ${batch} parts=${total} problems=${problems.length}`);
  for (const p of problems.slice(0, 20)) console.log(`  - ${p}`);
  if (problems.length > 20) console.log(`  … 另有 ${problems.length - 20} 条`);
  process.exit(1);
}
console.log(`PASS GATE ${batch} parts=${total} r=${lastR}`);
