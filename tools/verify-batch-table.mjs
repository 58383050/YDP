#!/usr/bin/env node
// 校验某批规则对照表：行数、seq 集合、原文逐字一致、状态取值、证据非空。
// 用法：node tools/verify-batch-table.mjs B00
// 末行必须为 PASS BATCH-TABLE <批次>
import { readFileSync, existsSync } from 'node:fs';

const batch = process.argv[2];
if (!batch || !/^B\d{2}$/.test(batch)) {
  console.error('用法: node tools/verify-batch-table.mjs B00');
  process.exit(2);
}

const plan = JSON.parse(readFileSync('ledger/BATCH_PLAN.json', 'utf8'));
const ledger = readFileSync('ledger/rules.jsonl', 'utf8')
  .split('\n')
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));
const bySeq = new Map(ledger.map((r) => [r.seq, r]));

const expected = plan.assignments
  .filter((a) => a.batch === batch)
  .sort((x, y) => x.seq - y.seq);

const mdPath = `artifacts/${batch}/rule-table.md`;
if (!existsSync(mdPath)) {
  console.error(`缺文件 ${mdPath}`);
  process.exit(1);
}

const lines = readFileSync(mdPath, 'utf8').split('\n');
const dataLines = lines.filter((l) => l.startsWith('| ') && !l.includes('规则ID') && !/^\|\s*-+/.test(l));

const unesc = (s) => s.replace(/\\\|/g, '|').replace(/<br>/g, '\n');
// 每格只去掉 markdown 的填充空格（首尾各 1 个），内容自身的尾空格必须保留，否则原文不再逐字
const pad = (s) => {
  let t = s;
  if (t.startsWith(' ')) t = t.slice(1);
  if (t.endsWith(' ')) t = t.slice(0, -1);
  return t;
};
const parsed = dataLines.map((l) => l.slice(1, -1).split(/(?<!\\)\|/).map(pad));

const fail = [];
const check = (name, ok, detail) => {
  if (!ok) fail.push(`${name}: ${detail}`);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
};

// T1 行数
check('T1 行数', parsed.length === expected.length, `表 ${parsed.length} / 计划 ${expected.length}`);

// T2 seq 序列
const gotSeq = parsed.map((c) => Number(c[1]));
const wantSeq = expected.map((a) => a.seq);
const seqOk = gotSeq.length === wantSeq.length && gotSeq.every((v, i) => v === wantSeq[i]);
check('T2 seq 序列', seqOk, seqOk ? `${wantSeq.length} 条顺序一致` : `差异位置 ${gotSeq.findIndex((v, i) => v !== wantSeq[i])}`);

// T3/T4 逐行对账本
let bad3 = [];
let bad4 = [];
parsed.forEach((c, i) => {
  const seq = Number(c[1]);
  const r = bySeq.get(seq);
  if (!r) {
    bad3.push(`seq ${seq} 不在账本`);
    return;
  }
  if (c[2] !== (r.id ?? '（无编号）')) bad3.push(`seq ${seq} id ${c[2]} ≠ ${r.id}`);
  if (c[3] !== r.file) bad3.push(`seq ${seq} file ${c[3]} ≠ ${r.file}`);
  if (c[4] !== String(r.index ?? '—')) bad3.push(`seq ${seq} index ${c[4]} ≠ ${r.index}`);
  const text = unesc(c[5]);
  if (text !== r.text) {
    let k = 0;
    while (k < text.length && text[k] === r.text[k]) k++;
    bad4.push(`seq ${seq} 原文第 ${k + 1} 字起不一致`);
  }
});
check('T3 id/原件/条目', bad3.length === 0, bad3.slice(0, 3).join('; '));
check('T4 原文逐字', bad4.length === 0, bad4.slice(0, 3).join('; '));

// T5 状态取值 + 证据非空
const allowed = new Set(['已实现', '待依赖', '不符', '未实现', '不涉及', '（待填）']);
const bad5 = [];
parsed.forEach((c) => {
  const seq = c[1];
  const status = c[9];
  if (!allowed.has(status)) bad5.push(`seq ${seq} 状态「${status}」越界`);
  if (status !== '（待填）' && (c[8] === '（待填）' || !c[8])) bad5.push(`seq ${seq} 已判状态但证据为空`);
  if (status === '已实现' && !/[.:：]|用例/.test(c[6])) bad5.push(`seq ${seq} 已实现但实现位置无定位`);
  if (status === '待依赖' && !/[.:：]|用例/.test(c[6])) bad5.push(`seq ${seq} 待依赖但实现位置无定位`);
});
check('T5 状态与证据', bad5.length === 0, bad5.slice(0, 3).join('; '));

// T6 fill.json 无多余键
const fillPath = `artifacts/${batch}/fill.json`;
if (existsSync(fillPath)) {
  const fill = JSON.parse(readFileSync(fillPath, 'utf8'));
  const keys = Object.keys(fill.rows ?? {});
  const extra = keys.filter((k) => !expected.some((a) => String(a.seq) === k));
  check('T6 fill 键集合', extra.length === 0, extra.length ? `多余键 ${extra.join(',')}` : `${keys.length} 键全部命中`);

  const idBad = keys.filter((k) => {
    const want = fill.rows[k]?.id;
    if (!want) return false;
    return bySeq.get(Number(k))?.id !== want;
  });
  check('T7 fill 行对齐', idBad.length === 0, idBad.length ? `seq ${idBad[0]} 的 id 与账本不符` : '已填行 id 全部对齐');
} else {
  console.log('SKIP T6 无 fill.json');
}

// 统计
const stat = {};
parsed.forEach((c) => (stat[c[9]] = (stat[c[9]] ?? 0) + 1));
console.log(
  `统计：${Object.entries(stat)
    .map(([k, v]) => `${k} ${v}`)
    .join(' / ')}`
);

if (fail.length) {
  console.log(`FAIL BATCH-TABLE ${batch}（${fail.length} 项）`);
  process.exit(1);
}
console.log(`PASS BATCH-TABLE ${batch}`);
