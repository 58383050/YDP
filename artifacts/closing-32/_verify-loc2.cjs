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
// index src/ by basename
const index = new Map();
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(js|mjs|vue|json|sql)$/.test(e.name)) {
      const b = e.name;
      if (!index.has(b)) index.set(b, []);
      index.get(b).push(p.split(path.sep).join('/'));
    }
  }
}
walk('src');

const lineCount = (p) => fs.readFileSync(p, 'utf8').split(/\r?\n/).length;
let bad = 0;
for (const r of all) {
  const loc = rows.get(r.rule)[6] || '';
  const refs = [...loc.matchAll(/(?:src\/[\w./-]+|[\w.-]+)\.(?:js|mjs|vue|json|sql):(\d+)(?:-(\d+))?/g)];
  // re-extract with the filename part
  const full = [...loc.matchAll(/((?:src\/)?[\w./-]+\.(?:js|mjs|vue|json|sql)):(\d+)(?:-(\d+))?/g)];
  if (full.length === 0) { console.log('NO LOC seq=' + r.seq + ' ' + r.rule); bad++; continue; }
  for (const [, p, s, e] of full) {
    const max = Number(e ?? s);
    let candidates;
    if (p.startsWith('src/')) candidates = fs.existsSync(p) ? [p] : [];
    else {
      const base = p.split('/').pop();
      candidates = (index.get(base) ?? []).filter((x) => x.endsWith('/' + p) || x.endsWith(p));
    }
    if (candidates.length === 0) { console.log('UNRESOLVED seq=' + r.seq + ' -> ' + p); bad++; continue; }
    const ok = candidates.some((c) => lineCount(c) >= max);
    if (!ok) { console.log('LINE OVER seq=' + r.seq + ' -> ' + p + ':' + max + ' candidates=' + candidates.join(',')); bad++; }
  }
}
console.log('rows=' + all.length + ' problems=' + bad);
