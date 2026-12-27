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
let e2eOnly = 0;
for (const r of all) {
  const ev = rows.get(r.rule)[8] || '';
  const paths = [...new Set([...ev.matchAll(/tests\/[\w./-]+\.(?:test|spec)\.(?:mjs|js)/g)].map((m) => m[0]))];
  const nodeTests = paths.filter((p) => !p.includes('/e2e/'));
  if (nodeTests.length === 0) {
    e2eOnly++;
    console.log('E2E-ONLY seq=' + r.seq + ' ' + r.rule + ' | ' + paths.join(', '));
  }
}
console.log('total=' + all.length + ' e2eOnly=' + e2eOnly);
