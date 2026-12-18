import fs from 'node:fs';

const text = fs.readFileSync('artifacts/acceptance/G_需求到新实现_验收矩阵.csv', 'utf8').replace(/^\uFEFF/, '');
const ids = [
  'G-CAND-05', 'G-CAND-08', 'G-CAND-86', 'G-CAND-118', 'G-CAND-119', 'G-CAND-135',
  'G-CAND-477', 'G-CAND-482', 'G-CAND-484', 'G-CAND-485', 'G-CAND-536', 'G-CAND-542',
  'G-CAND-553', 'G-CAND-554',
];
function parseLine(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (q) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i += 1; } else q = false;
      } else cur += ch;
    } else if (ch === ',') { out.push(cur); cur = ''; }
    else if (ch === '"') q = true;
    else cur += ch;
  }
  out.push(cur);
  return out;
}
const rows = text.split('\r\n').filter(Boolean).map(parseLine);
let bad = 0;
for (const id of ids) {
  const row = rows.find((fields) => fields[0] === id);
  const ok = row && row[9] === '已实现' && row[6] && row[7] && row[8];
  if (!ok) bad += 1;
  console.log(`${id}\t${row?.[9]}\tloc=${row?.[6]?.length ?? 0}\tplan=${row?.[7]?.length ?? 0}\tev=${row?.[8]?.length ?? 0}`);
}
if (bad !== 0) throw new Error(`${bad} rows not closed`);
console.log(`OK ${ids.length} rows`);
