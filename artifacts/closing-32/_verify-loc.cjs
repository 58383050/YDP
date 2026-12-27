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
  const loc = rows.get(r.rule)[6] || '';
  const refs = [...loc.matchAll(/(src\/[\w./-]+\.(?:js|mjs|vue|json|sql)):(\d+)(?:-(\d+))?/g)];
  if (refs.length === 0) { console.log('NO LOC seq=' + r.seq + ' ' + r.rule); bad++; continue; }
  for (const [, p, s, e] of refs) {
    if (!fs.existsSync(p)) { console.log('MISSING FILE seq=' + r.seq + ' -> ' + p); bad++; continue; }
    const n = fs.readFileSync(p, 'utf8').split(/\r?\n/).length;
    const max = Number(e ?? s);
    if (max > n) { console.log('LINE OVER seq=' + r.seq + ' -> ' + p + ':' + max + ' > ' + n); bad++; }
  }
}
console.log('rows=' + all.length + ' problems=' + bad);
