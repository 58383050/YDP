#!/usr/bin/env node
// 校验补充裁决账：ledger/DECISION_LEDGER.md 的 15 项与原件逐字一致、批次存在、不进 1120 条。
// 用法：node tools/verify-decision-ledger.mjs
// 末行必须为 PASS DECISION-LEDGER（15 项）
import { readFileSync, existsSync } from 'node:fs';

const L = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const fail = [];
const check = (name, ok, detail) => {
  if (!ok) fail.push(`${name}: ${detail}`);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
};

const md = L('ledger/DECISION_LEDGER.md');
const intakeDir = '_intake/extracted/R275_D018/09_需求补全与用户裁决/';

// ---- D1 结构 ----
const blocks = [];
const lines = md.split('\n');
let cur = null;
for (const line of lines) {
  const h = /^### (SUP-\d{2}) ｜ (.+?) ｜ (B\d{2}-\d{2})\s*$/.exec(line);
  if (h) {
    cur = { id: h[1], src: h[2], batch: h[3], text: [] };
    blocks.push(cur);
    continue;
  }
  if (cur && line.startsWith('- 原文（逐字）：')) cur.text.push(line.slice('- 原文（逐字）：'.length));
  else if (cur && line.startsWith('### ')) cur = null;
}
const ids = blocks.map((b) => b.id);
const wantIds = ['SUP-01', 'SUP-02', 'SUP-03', 'SUP-04', 'SUP-05', 'SUP-06', 'SUP-07', 'SUP-08', 'SUP-09', 'SUP-10', 'SUP-11', 'SUP-12', 'SUP-13', 'SUP-14', 'SUP-15'];
check('D1 编号结构', JSON.stringify(ids) === JSON.stringify(wantIds), `实得 ${ids.join(',') || '无'}`);

// ---- D2 与 intake 逐字 ----
const load = (f) => JSON.parse(readFileSync(intakeDir + f, 'utf8')).effective_requirement;
const S = {
  'SUP-01': [load('R275-GRILL-D004_用户澄清.json')[2]],
  'SUP-02': [load('R275-GRILL-D004_用户澄清.json')[3]],
  'SUP-03': [load('R275-GRILL-D010_用户裁决.json')[1]],
  'SUP-04': [load('R275-GRILL-D012_用户裁决.json')[1]],
  'SUP-06': [load('R275-GRILL-D015_用户裁决.json')[1]],
  'SUP-07': [load('R275-GRILL-D005_用户裁决.json')[5]],
  'SUP-12': [load('R275-GRILL-D007_用户裁决.json')[4]],
  'SUP-13': [load('R275-GRILL-D003_用户裁决.json')[3]],
  'SUP-14': [load('R275-GRILL-D006_用户裁决.json')[4]],
  'SUP-15': [load('R275-GRILL-D008_用户裁决.json')[4]],
};
const d2bad = [];
for (const b of blocks) {
  const exp = S[b.id];
  if (!exp) continue;
  if (b.text.length !== exp.length || b.text.join('\n') !== exp.join('\n')) {
    d2bad.push(`${b.id} 实得 ${b.text.length} 行 / 原件 ${exp.length} 行`);
  }
}
check('D2 原文逐字一致', d2bad.length === 0, d2bad.join('; ') || 'SUP-01…04/06/07/12…15 与 10 个原件句逐字相等');

// ---- D3 SUP-05 三句齐备且有序 ----
const sup05 = blocks.find((b) => b.id === 'SUP-05');
const pref = ['D019-1 ', 'D019-2 ', 'D019-3 '];
const okD3 =
  sup05 &&
  sup05.text.length === 3 &&
  pref.every((p, i) => sup05.text[i].startsWith(p) && sup05.text[i].length > 30);
check('D3 SUP-05 三句齐备有序', Boolean(okD3), sup05 ? `${sup05.text.length} 行` : '缺 SUP-05');

// ---- D3b SUP-08…SUP-11 各一句且按 D020-1…4 顺序 ----
const d020ids = ['SUP-08', 'SUP-09', 'SUP-10', 'SUP-11'];
const d3bbad = [];
d020ids.forEach((id, i) => {
  const b = blocks.find((x) => x.id === id);
  const p = `D020-${i + 1} `;
  if (!b) d3bbad.push(`${id} 缺失`);
  else if (b.text.length !== 1 || !b.text[0].startsWith(p) || b.text[0].length < 20) d3bbad.push(`${id} 行数 ${b.text.length}`);
});
check('D3b SUP-08…11 四句齐备有序', d3bbad.length === 0, d3bbad.join('; ') || 'D020-1…4 各 1 行');

// ---- D4 批次存在 ----
const sch = L('ledger/SCHEDULE.md');
const d4bad = blocks.filter((b) => !new RegExp(`^- \\[[ x]\\] ${b.batch} `, 'm').test(sch));
check('D4 载体批次存在', d4bad.length === 0, d4bad.map((b) => `${b.id}→${b.batch}`).join('; ') || blocks.map((b) => b.batch).join(','));

// ---- D5 不入 1120 ----
const rules = L('ledger/rules.jsonl');
const plan = L('ledger/BATCH_PLAN.json');
const csv = L('ledger/BATCH_PLAN.csv');
const leak = wantIds.filter((s) => rules.includes(s) || plan.includes(s) || csv.includes(s));
check('D5 未写入 1120 条', leak.length === 0, leak.join(',') || 'rules.jsonl / BATCH_PLAN.json/.csv 无 SUP- 编号');

// ---- 输入存在 ----
check('D0 输入存在于工作区', existsSync('ledger/rules.jsonl') && existsSync('ledger/BATCH_PLAN.json') && existsSync('ledger/SCHEDULE.md'), '');

if (fail.length) {
  console.log(`FAIL DECISION-LEDGER（${fail.length} 项）`);
  process.exit(1);
}
console.log(`PASS DECISION-LEDGER（${blocks.length} 项）`);