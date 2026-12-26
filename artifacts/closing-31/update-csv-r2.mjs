// CLOSING-31 整改 r2：把本轮 fill.json 的 loc/plan/ev 同步进验收矩阵（保留 BOM 与 CRLF）。
import fs from 'node:fs';

const csvPath = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv';
const ids = new Set(['G-CAND-05', 'G-CAND-08', 'G-CAND-86', 'G-CAND-482', 'G-CAND-524', 'G-CAND-553']);

const ledger = {};
for (const batch of ['B05', 'B06', 'B07', 'B10', 'B11']) {
  const data = JSON.parse(fs.readFileSync(`artifacts/${batch}/fill.json`, 'utf8'));
  for (const row of Object.values(data.rows)) {
    if (ids.has(row.id)) ledger[row.id] = row;
  }
}

function parseLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else if (ch === '"') {
      quoted = true;
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function quote(field) {
  return /[",\r\n]/.test(field) ? `"${field.replace(/"/g, '""')}"` : field;
}

const text = fs.readFileSync(csvPath, 'utf8');
const bom = text.startsWith('\uFEFF') ? '\uFEFF' : '';
const lines = text.replace(/^\uFEFF/, '').split('\r\n');
let updated = 0;
for (let i = 0; i < lines.length; i += 1) {
  if (lines[i] === '') continue;
  const fields = parseLine(lines[i]);
  const row = ledger[fields[0]];
  if (!row) continue;
  fields[6] = row.loc;
  fields[7] = row.plan;
  fields[8] = row.ev;
  lines[i] = fields.map(quote).join(',');
  updated += 1;
}
if (updated !== ids.size) throw new Error(`expected ${ids.size}, updated ${updated}`);
fs.writeFileSync(csvPath, bom + lines.join('\r\n'), 'utf8');
console.log(`updated ${updated} rows`);
