#!/usr/bin/env node
/**
 * 校验「规则分批计划」的结构不变量。判据全部来自需求包与 ledger/rules.jsonl，
 * 不引用 tools/export-batch-plan.mjs 的任何映射表（避免自证）。
 *
 * 通过条件（任一不满足即 FAIL）：
 *   V1 覆盖：rules.jsonl 的 1120 个 seq 在计划中各出现且仅出现一次，无多余 seq
 *   V2 G 规则：每条 G-CAND-* 的批次 = 验收矩阵 `需求模块` 对应的批次
 *   V3 UI 引用：UI_CHOICES 中带 decision_ref 的记录，批次 = 被引用 G 的批次
 *   V4 整册一致：GM_F01…F15 / PF / FS / RULE_PRECEDENCE 各自不跨批次；GENERAL 逐条与覆盖表一致，表外全归 B01
 *   V5 批次表：计划出现的批次都在 BATCH_SUMMARY 中；每个批次非空；计数与逐条归属一致
 *   V6 依赖：deps 只指向已定义批次，且 deps 的 order 严格小于本批 order
 *   V7 账本对齐：计划中的 (seq,id,file) 与 rules.jsonl 逐条一致
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const records = fs.readFileSync(path.join(ROOT, 'ledger', 'rules.jsonl'), 'utf8').trim().split(/\r?\n/).map(JSON.parse);
const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'ledger', 'BATCH_PLAN.json'), 'utf8'));
const summary = JSON.parse(fs.readFileSync(path.join(ROOT, 'ledger', 'BATCH_SUMMARY.json'), 'utf8'));

const matrixCsv = fs.readFileSync(path.join(
  ROOT, '_intake', 'extracted', 'R275_D018', '04_开发执行与验收', 'G_需求到新实现_验收矩阵.csv'), 'utf8').replace(/^\uFEFF/, '');
const MODULE_BATCH = { M00: 'B01', M01: 'B05', M02: 'B03', M03: 'B02', M04: 'B06', M05: 'B04', M06: 'B10', M07: 'B07', M08: 'B09', M09: 'B08', M10: 'B11' };
const gModule = new Map();
for (const line of matrixCsv.split(/\r?\n/).filter(Boolean).slice(1)) {
  const [id, mod] = line.split(',');
  if (/^G-CAND-\d+$/.test(id)) gModule.set(id, mod);
}

const fails = [];
const notes = [];
const asg = new Map(plan.assignments.map(a => [a.seq, a]));
const batchIds = new Set(summary.batches.map(b => b.id));

// V1 覆盖
if (plan.assignments.length !== records.length) fails.push(`V1 条数不符：计划 ${plan.assignments.length} ≠ 账本 ${records.length}`);
if (asg.size !== plan.assignments.length) fails.push('V1 计划内 seq 重复');
for (const r of records) if (!asg.has(r.seq)) fails.push(`V1 账本 seq ${r.seq} 未分配`);

// V7 账本对齐
for (const r of records) {
  const a = asg.get(r.seq);
  if (!a) continue;
  if ((a.id ?? '') !== (r.id ?? '') || a.file !== r.file) fails.push(`V7 seq ${r.seq} 与账本不一致：${a.id}/${a.file} vs ${r.id}/${r.file}`);
  if (!batchIds.has(a.batch)) fails.push(`V5 seq ${r.seq} 批次 ${a.batch} 不在批次表`);
}

// V2 G 规则
for (const r of records) {
  if (!/^G-CAND-\d+$/.test(r.id ?? '')) continue;
  const want = MODULE_BATCH[gModule.get(r.id)];
  const got = asg.get(r.seq)?.batch;
  if (!want) fails.push(`V2 ${r.id} 不在验收矩阵`);
  else if (got !== want) fails.push(`V2 ${r.id} 应为 ${want}，实为 ${got}`);
}

// V3 UI 引用
for (const r of records) {
  if (r.file !== 'UI_CHOICES_EFFECTIVE.json') continue;
  const ref = r.record?.decision_ref;
  if (!ref) continue;
  const want = MODULE_BATCH[gModule.get(ref)];
  const got = asg.get(r.seq)?.batch;
  if (!want) fails.push(`V3 ${r.id} 引用的 ${ref} 不在验收矩阵`);
  else if (got !== want) fails.push(`V3 ${r.id} 应随 ${ref} 归 ${want}，实为 ${got}`);
}

// V4 整册一致（GENERAL 除外：逐条对覆盖表，表源 artifacts/B01/remap-proposal.md §2，表外必须全归 B01）
const wholeFiles = ['PF_CURRENT.json', 'FS_CURRENT_EFFECTIVE.json', 'RULE_PRECEDENCE_G557.json'];
for (let i = 1; i <= 15; i++) wholeFiles.push(`GM_F${String(i).padStart(2, '0')}.json`);
for (const f of wholeFiles) {
  const set = new Set(records.filter(r => r.file === f).map(r => asg.get(r.seq)?.batch));
  if (set.size !== 1) fails.push(`V4 ${f} 跨批次：${[...set].join(',')}`);
}
const GENERAL_REMAP = new Map([...fs.readFileSync(path.join(ROOT, 'artifacts', 'B01', 'remap-proposal.md'), 'utf8')
  .matchAll(/^\|\s*(\d{4})\s*\|[^|]*\|[^|]*\|\s*(B\d\d)/gm)].map(m => [Number(m[1]), m[2]]));
if (GENERAL_REMAP.size !== 28) fails.push(`V4 覆盖表条目 ${GENERAL_REMAP.size} ≠ 28（漏项或多出）`);
for (const r of records.filter(x => x.file === 'GENERAL_LOCKED.json')) {
  const want = GENERAL_REMAP.get(r.seq) ?? 'B01';
  if (!batchIds.has(want)) fails.push(`V4 覆盖表 seq ${r.seq} 指向未定义批次 ${want}`);
  else if (asg.get(r.seq)?.batch !== want) fails.push(`V4 GENERAL ${r.seq} ${r.id} 应为 ${want}，实为 ${asg.get(r.seq)?.batch}`);
}

// V5 计数
const counts = new Map();
for (const a of plan.assignments) counts.set(a.batch, (counts.get(a.batch) ?? 0) + 1);
for (const b of summary.batches) {
  if ((counts.get(b.id) ?? 0) !== b.records) fails.push(`V5 ${b.id} 汇总 ${b.records} ≠ 逐条 ${counts.get(b.id) ?? 0}`);
  if (b.records === 0) fails.push(`V5 ${b.id} 空批`);
}
const total = summary.batches.reduce((s, b) => s + b.records, 0);
if (total !== records.length) fails.push(`V5 批次合计 ${total} ≠ ${records.length}`);

// V6 依赖
const order = new Map(summary.batches.map(b => [b.id, b.order]));
for (const b of summary.batches) {
  for (const d of b.deps) {
    if (!order.has(d)) fails.push(`V6 ${b.id} 依赖未定义批次 ${d}`);
    else if (order.get(d) >= b.order) fails.push(`V6 ${b.id} 依赖 ${d} 的 order 不小于自身`);
  }
}

// 判断性归属清单（basis=record:），供人工逐条核对
const judged = plan.assignments.filter(a => a.basis.startsWith('record:'));
for (const a of judged) {
  const r = records.find(x => x.seq === a.seq);
  const rec = r.record ?? {};
  const label = [rec.title, rec.topic, rec.name, rec.rule].find(v => typeof v === 'string' && v.trim()) ?? '';
  notes.push(`  ${a.batch}  ${String(a.id).padEnd(34)} ${String(label).replace(/\s+/g, ' ').slice(0, 46)}`);
}

const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');

console.log(`记录 ${records.length}｜批次 ${summary.batches.length}｜判断性归属 ${judged.length}`);
console.log('逐条归属指纹（sha256）：BATCH_PLAN.csv ' + sha('ledger/BATCH_PLAN.csv'));
console.log('判断性归属清单（需人工核对每条主题与批次是否匹配）：');
for (const n of notes) console.log(n);
if (fails.length) {
  console.log(`\nFAIL ${fails.length} 项：`);
  for (const f of fails.slice(0, 60)) console.log('  ' + f);
  process.exitCode = 1;
} else {
  console.log('\nPASS V1–V7');
}
