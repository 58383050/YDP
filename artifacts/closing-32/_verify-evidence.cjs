const fs = require('fs');
const path = require('path');
const all = JSON.parse(fs.readFileSync('artifacts/closing-32/b03-68.json', 'utf8'));
const csvPath = path.join('artifacts', 'acceptance', fs.readdirSync('artifacts/acceptance').find((n) => n.endsWith('.csv')));
const lines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/);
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
let bad = 0;
for (const r of all) {
  const c = rows.get(r.rule);
  const ev = c[8] || '';
  const paths = [...ev.matchAll(/tests\/[\w./-]+\.(?:test|spec)\.(?:mjs|js)/g)].map((m) => m[0]);
  if (paths.length === 0) { console.log('NO TEST PATH seq=' + r.seq + ' ' + r.rule + ' ev=' + ev.slice(0, 80)); bad++; continue; }
  for (const p of new Set(paths)) {
    if (!fs.existsSync(p)) { console.log('MISSING seq=' + r.seq + ' ' + r.rule + ' -> ' + p); bad++; }
  }
}
console.log('rows=' + all.length + ' problems=' + bad);
