const fs = require('fs');
const f = 'artifacts/closing-32/rows-update.json';
const rows = JSON.parse(fs.readFileSync(f, 'utf8'));
let n = 0;
for (const [seq, row] of Object.entries(rows)) {
  if (!row.loc.includes('panel-model.js:178-193')) continue;
  row.loc = row.loc.replace('panel-model.js:178-193', 'panel-model.js:176-190');
  n++;
  console.log('patched seq', seq);
}
fs.writeFileSync(f, JSON.stringify(rows, null, 2) + '\n', 'utf8');
console.log('patched', n);
