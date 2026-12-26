const fs = require('fs');
const all = JSON.parse(fs.readFileSync('artifacts/closing-32/b03-68.json', 'utf8'));
const lines = fs.readFileSync('artifacts/acceptance/G_需求到新实现_验收矩阵.csv', 'utf8').split(/\r?\n/);
function parse(line) {
  const out = []; let cur = ''; let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false; else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur); return out;
}
const rows = new Map();
for (const line of lines.slice(1)) {
  if (!line.trim()) continue;
  const c = parse(line);
  rows.set(c[0], c);
}
const counts = {};
for (const r of all) {
  const c = rows.get(r.rule);
  if (!c) { console.log('MISSING CSV ' + r.rule); continue; }
  counts[c[9]] = (counts[c[9]] || 0) + 1;
  if (c[9] !== '已实现') console.log('seq=' + r.seq + ' ' + r.rule + ' -> ' + c[9]);
}
console.log(JSON.stringify(counts));
