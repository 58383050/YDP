// CLOSING-32 整改 r15：三载体逐字段核对（fill.json / 验收矩阵 CSV / rule-table.md）。
// 用法：node artifacts/closing-32/_check-carriers-r15.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const fill = JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/B03/fill.json'), 'utf8'));
const csv = fs.readFileSync(path.join(ROOT, 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'), 'utf8');
const table = fs.readFileSync(path.join(ROOT, 'artifacts/B03/rule-table.md'), 'utf8');

const SEQS = ['148', '156', '158'];
const csvRows = new Map();
for (const line of csv.split(/\r?\n/)) {
  if (!line.trim()) continue;
  const cells = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { cells.push(cur); cur = ''; }
    else cur += ch;
  }
  cells.push(cur);
  csvRows.set(cells[0], cells);
}

let bad = 0;
for (const seq of SEQS) {
  const row = fill.rows[seq];
  const cells = csvRows.get(row.id);
  if (!cells) { console.log(`FAIL ${seq} ${row.id} 不在 CSV`); bad += 1; continue; }
  for (const [name, idx] of [['loc', 6], ['plan', 7], ['ev', 8], ['status', 9]]) {
    if (cells[idx] !== row[name]) {
      console.log(`FAIL ${seq} ${row.id} ${name} fill≠csv`);
      bad += 1;
    }
  }
  const tableLine = table.split('\n').find((line) => line.includes(`| ${seq} | ${row.id} |`));
  if (!tableLine) { console.log(`FAIL ${seq} ${row.id} 不在 rule-table.md`); bad += 1; continue; }
  const checks = [
    ['loc', 'page-identity.js:196-207'],
    ['loc', '`commissions`/`hire`/`orders`/`trades` 只属于账号主人'],
    ['plan', '逗号后另起子句不属于前一句的补语'],
    ['ev', 'F-12 r15'],
    ['status', row.status],
  ];
  for (const [name, needle] of checks) {
    if (!tableLine.includes(needle)) {
      console.log(`FAIL ${seq} ${row.id} rule-table 缺 ${name}:${needle}`);
      bad += 1;
    }
  }
}
console.log(`CARRIERS=${bad === 0 ? 'PASS' : 'FAIL'} rows=${SEQS.length} bad=${bad}`);
process.exitCode = bad === 0 ? 0 : 1;
