const fs = require('fs');
const path = require('path');
const csvPath = path.join('artifacts', 'acceptance', fs.readdirSync('artifacts/acceptance').find((n) => n.endsWith('.csv')));
const lines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/);
const want = new Set(process.argv.slice(2));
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
for (const line of lines.slice(1)) {
  if (!line.trim()) continue;
  const c = parse(line);
  if (!want.has(c[0])) continue;
  console.log('===== ' + c[0] + ' | ' + c[1] + ' | ' + c[3]);
  console.log('LOC: ' + c[6]);
  console.log('PLAN: ' + c[7]);
  console.log('EV: ' + c[8]);
  console.log('ST: ' + c[9]);
  console.log('');
}
