const fs = require('fs');
const path = require('path');
const all = JSON.parse(fs.readFileSync('artifacts/closing-32/b03-68.json', 'utf8'));
const dirs = ['tests/unit/b03', 'tests/integration/b03', 'tests/unit', 'tests/integration', 'tests/e2e'];
const names = [];
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else names.push(p.split(path.sep).join('/'));
  }
}
for (const d of dirs) if (fs.existsSync(d)) walk(d);
for (const r of all) {
  const hit = names.filter((n) => {
    const b = path.basename(n);
    return b.startsWith(r.seq + '-') || b.startsWith(r.seq + '_');
  });
  const mention = names.filter((n) => fs.readFileSync(n, 'utf8').includes(r.seq + ' '));
  if (!hit.length) {
    console.log('NO FILE  seq=' + r.seq + ' rule=' + r.rule + ' ledger=' + r.ledger +
      ' | mentions: ' + mention.slice(0, 4).map((x) => path.basename(x)).join(', '));
  }
}
