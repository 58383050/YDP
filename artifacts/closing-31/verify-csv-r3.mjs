import fs from 'node:fs';
const text = fs.readFileSync('artifacts/acceptance/G_需求到新实现_验收矩阵.csv', 'utf8').replace(/^\uFEFF/, '');
const ids = new Set(['G-CAND-05','G-CAND-08','G-CAND-86','G-CAND-482','G-CAND-524','G-CAND-553']);
const ledger = {};
for (const b of ['B05','B06','B07','B10','B11']) {
  const d = JSON.parse(fs.readFileSync(`artifacts/${b}/fill.json`,'utf8'));
  for (const r of Object.values(d.rows)) if (ids.has(r.id)) ledger[r.id] = r;
}
function parseLine(line){const out=[];let cur='';let q=false;for(let i=0;i<line.length;i++){const ch=line[i];if(q){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}else if(ch===','){out.push(cur);cur='';}else if(ch==='"')q=true;else cur+=ch;}out.push(cur);return out;}
const rows = text.split('\r\n').filter(Boolean).map(parseLine);
let bad = 0;
for (const id of ids) {
  const row = rows.find((f) => f[0] === id);
  const r = ledger[id];
  const ok = row && row[6] === r.loc && row[7] === r.plan && row[8] === r.ev;
  if (!ok) { bad++; console.log('MISMATCH', id); }
}
const allIds = rows.map((f) => f[0]);
console.log(`rows=${rows.length} unique=${new Set(allIds).size} mismatch=${bad}`);
