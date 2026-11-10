#!/usr/bin/env node
// 校验施工排期覆盖性：ledger/SCHEDULE.md 的勾选项 seq 与 ledger/BATCH_PLAN.json 逐条对齐。
// 用法：node tools/verify-schedule.mjs
// 末行必须为 PASS SCHEDULE
import { readFileSync } from 'node:fs';

const plan = JSON.parse(readFileSync('ledger/BATCH_PLAN.json', 'utf8'));
const md = readFileSync('ledger/SCHEDULE.md', 'utf8').split('\n');

const fail = [];
const check = (name, ok, detail) => {
  if (!ok) fail.push(`${name}: ${detail}`);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
};

const itemLines = md.filter((l) => /^- \[[ x]\] B\d{2}-\d{2} /.test(l));

const expand = (spec) => {
  const out = [];
  for (const part of spec.split(',').map((s) => s.trim()).filter(Boolean)) {
    const m = /^(\d+)-(\d+)$/.exec(part);
    if (m) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      for (let i = a; i <= b; i++) out.push(i);
    } else {
      out.push(Number(part));
    }
  }
  return out;
};

const parsed = [];
const badFormat = [];
for (const line of itemLines) {
  const m = /^- \[[ x]\] (B\d{2})-(\d{2}) .*〔seq ([0-9,\- ]+)〕\s*$/.exec(line);
  if (!m) {
    badFormat.push(line.slice(0, 60));
    continue;
  }
  parsed.push({ batch: m[1], no: m[2], seqs: expand(m[3]) });
}

check('S1 行格式', badFormat.length === 0, badFormat.length ? `${badFormat.length} 行不合格式，首条「${badFormat[0]}」` : `${itemLines.length} 项`);

// 每项 seq 不重复
const dup = [];
for (const it of parsed) {
  const seen = new Set();
  for (const s of it.seqs) {
    if (seen.has(s)) dup.push(`${it.batch}-${it.no} seq ${s}`);
    seen.add(s);
  }
}
check('S2 项内无重复', dup.length === 0, dup.slice(0, 3).join('; '));

// 全表覆盖：与 BATCH_PLAN 的 1120 条一一对应
const want = new Map(plan.assignments.map((a) => [a.seq, a.batch]));
const got = new Map();
const crossBatch = [];
for (const it of parsed) {
  for (const s of it.seqs) {
    if (got.has(s)) crossBatch.push(`seq ${s} 出现在 ${got.get(s)} 与 ${it.batch}-${it.no}`);
    got.set(s, `${it.batch}-${it.no}`);
    if (want.has(s) && want.get(s) !== it.batch) {
      crossBatch.push(`seq ${s} 归 ${want.get(s)}，本文件放在 ${it.batch}`);
    }
  }
}
check('S3 跨项/跨批重复', crossBatch.length === 0, crossBatch.slice(0, 3).join('; '));

const missing = [...want.keys()].filter((s) => !got.has(s));
const extra = [...got.keys()].filter((s) => !want.has(s));
check('S4 覆盖完整', missing.length === 0 && extra.length === 0, `漏 ${missing.length} 条${missing.length ? '（首条 ' + missing[0] + '）' : ''}；多 ${extra.length} 条`);

// 每批项数 ≥1 且 §1 规则数与计划一致
const perBatch = new Map();
for (const it of parsed) perBatch.set(it.batch, (perBatch.get(it.batch) ?? 0) + 1);
const planCount = new Map();
for (const a of plan.assignments) planCount.set(a.batch, (planCount.get(a.batch) ?? 0) + 1);
const badBatch = [];
for (const [b, n] of planCount) {
  if (!perBatch.has(b)) badBatch.push(`${b} 无勾选项`);
  const row = md.find((l) => l.startsWith(`| `) && l.includes(`| ${b} |`));
  if (row) {
    const cells = row.split('|').map((c) => c.trim());
    const rules = Number(cells[5]);
    const items = Number(cells[4]);
    if (rules !== n) badBatch.push(`${b} 表内规则数 ${cells[5]} ≠ 计划 ${n}`);
    if (items !== perBatch.get(b)) badBatch.push(`${b} 表内项数 ${cells[4]} ≠ 实际 ${perBatch.get(b)}`);
  } else {
    badBatch.push(`${b} 不在 §1 批次表`);
  }
}
check('S5 批次表与项数', badBatch.length === 0, badBatch.slice(0, 3).join('; '));

// S6 后发需求：§6 的条目与勾选表工作副本的非 G 行一一对应，@批次与「需求模块」列一致。
// 后发需求不入 1120，但同样是收口判据；漏登记或批次漂移即失败。
const accPath = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv';
const supLines = md.filter((l) => /^- \[[ x]\] (?:SUP|REQ-D019)-\d+ @B\d{2}(?:\/B\d{2})* /.test(l));
const sup = [];
const supBad = [];
for (const line of supLines) {
  const m = /^- \[[ x]\] ((?:SUP|REQ-D019)-\d+) @(B\d{2}(?:\/B\d{2})*) /.exec(line);
  if (!m) { supBad.push(line.slice(0, 40)); continue; }
  sup.push({ id: m[1], batches: m[2] });
}
const csv = readFileSync(accPath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).slice(1);
const csvSup = new Map();
for (const row of csv) {
  const c = row.split(',');
  if (c[0].startsWith('G-CAND-')) continue;
  csvSup.set(c[0], c[1]);
}
const supIdDup = sup.map((s) => s.id).filter((id, i, a) => a.indexOf(id) !== i);
const onlyMd = [...sup.map((s) => s.id)].filter((id) => !csvSup.has(id));
const onlyCsv = [...csvSup.keys()].filter((id) => !sup.some((s) => s.id === id));
const supDrift = sup.filter((s) => csvSup.has(s.id) && csvSup.get(s.id) !== s.batches)
  .map((s) => `${s.id} §6=${s.batches} 勾选表=${csvSup.get(s.id)}`);
const supProblem = [...supBad, ...supIdDup.map((x) => `重复 ${x}`), ...onlyMd.map((x) => `§6 多 ${x}`), ...onlyCsv.map((x) => `§6 漏 ${x}`), ...supDrift];
check('S6 后发需求对应', supProblem.length === 0, `${sup.length} 条${supProblem.length ? '；' + supProblem.slice(0, 3).join('; ') : ''}`);

if (fail.length) {
  console.log(`FAIL SCHEDULE（${fail.length} 项）`);
  process.exit(1);
}
console.log(`PASS SCHEDULE（${parsed.length} 项 / ${got.size} 条 / 后发 ${sup.length}）`);
