#!/usr/bin/env node
// 生成某批的规则对照表：原文列由账本机械填入，四列判定来自 artifacts/<批次>/fill.json。
// 产物：artifacts/<批次>/rule-table.md（可重复生成，原文不可手改）
// 用法：node tools/export-batch-table.mjs B01
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

const batch = process.argv[2];
if (!batch || !/^B\d{2}$/.test(batch)) {
  console.error('用法: node tools/export-batch-table.mjs B01');
  process.exit(2);
}

const plan = JSON.parse(readFileSync('ledger/BATCH_PLAN.json', 'utf8'));
const ledger = readFileSync('ledger/rules.jsonl', 'utf8')
  .split('\n')
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));

const bySeq = new Map(ledger.map((r) => [r.seq, r]));
const rows = plan.assignments
  .filter((a) => a.batch === batch)
  .sort((x, y) => x.seq - y.seq);

if (rows.length === 0) {
  console.error(`批次 ${batch} 无记录`);
  process.exit(1);
}

const fillPath = `artifacts/${batch}/fill.json`;
const fill = existsSync(fillPath) ? JSON.parse(readFileSync(fillPath, 'utf8')) : { rows: {}, notes: [] };

const esc = (s) =>
  String(s ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br>');

const out = [];
out.push(`# ${batch} 规则对照表`);
out.push('');
out.push(`- 记录数：${rows.length}`);
out.push(`- 原文来源：\`ledger/rules.jsonl\`（派生自 \`_intake/extracted/R275_D018/02_现行规则原件_已修正/\`）`);
out.push(`- 四列判定来源：\`${fillPath}\``);
out.push(`- 复跑：\`node tools/export-batch-table.mjs ${batch}\`；校验：\`node tools/verify-batch-table.mjs ${batch}\``);
out.push(`- 「原文」列由导出器逐字填入，不得手改；判定列只回答落点、判法、验法，不复述规则。`);
out.push(`- 状态取值：已实现 / 待依赖（须在 fill.json 写 depends 数组） / 不符 / 未实现 / 不涉及。「已实现」须附 \`文件:行\` 或用例名；「不涉及」须附包内证据编号。`);
out.push('');
out.push('| 序号 | seq | 规则ID | 原件 | 条目 | 原文（逐字，字段换行以 `<br>` 表示） | 实现位置 | 验收计划 | 证据 | 状态 |');
out.push('|---:|---:|---|---|---:|---|---|---|---|---|');

rows.forEach((a, i) => {
  const r = bySeq.get(a.seq);
  if (!r) {
    console.error(`账本缺 seq=${a.seq}`);
    process.exit(1);
  }
  const f = fill.rows?.[String(a.seq)] ?? {};
  if (f.id && f.id !== r.id) {
    console.error(`fill.json seq=${a.seq} 的 id=${f.id} 与账本 ${r.id} 不符（填错行）`);
    process.exit(1);
  }
  const cell = (v) => esc(v ?? '（待填）') || '（待填）';
  out.push(
    `| ${i + 1} | ${a.seq} | ${r.id ?? '（无编号）'} | ${r.file} | ${r.index ?? '—'} | ${esc(r.text)} | ${cell(f.loc)} | ${cell(f.plan)} | ${cell(f.ev)} | ${cell(f.status)} |`
  );
});

if (fill.notes?.length) {
  out.push('');
  out.push('## 表尾说明');
  out.push('');
  fill.notes.forEach((n) => out.push(`- ${n}`));
}

out.push('');
const path = `artifacts/${batch}/rule-table.md`;
mkdirSync(dirname(path), { recursive: true });
writeFileSync(path, out.join('\n') + '\n', 'utf8');
const filled = rows.filter((a) => fill.rows?.[String(a.seq)]?.status).length;
console.log(`${batch}：${rows.length} 条，已判定 ${filled}，未判定 ${rows.length - filled} → ${path}`);
