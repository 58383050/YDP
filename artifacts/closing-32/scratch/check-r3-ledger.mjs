import fs from 'node:fs';

function parseCsv(text) {
  const rows = [];
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (line === '') continue;
    const out = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
        else if (ch === '"') quoted = false;
        else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    rows.push(out);
  }
  return rows;
}

const src = parseCsv(fs.readFileSync('_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv', 'utf8'));
const work = parseCsv(fs.readFileSync('artifacts/acceptance/G_需求到新实现_验收矩阵.csv', 'utf8'));
console.log('source rows', src.length, 'work rows', work.length);

const srcMap = new Map(src.map((r) => [r[0], r]));
const workMap = new Map(work.map((r) => [r[0], r]));
let headMismatch = 0;
for (const [id, r] of srcMap) {
  const w = workMap.get(id);
  if (!w) { headMismatch += 1; continue; }
  for (let i = 0; i < 6; i += 1) if (r[i] !== w[i]) { headMismatch += 1; break; }
}
console.log('first-six-column mismatches', headMismatch);

const fill = JSON.parse(fs.readFileSync('artifacts/B03/fill.json', 'utf8'));
const ruleOf = {
  1006: 'G-CAND-128', 196: 'G-CAND-204', 191: 'G-CAND-199', 188: 'G-CAND-196',
  192: 'G-CAND-200', 193: 'G-CAND-201', 194: 'G-CAND-202', 190: 'G-CAND-198',
  186: 'G-CAND-194', 492: 'G-CAND-513', 491: 'G-CAND-512', 148: 'G-CAND-155',
  152: 'G-CAND-159', 156: 'G-CAND-163', 158: 'G-CAND-165', 168: 'G-CAND-176',
};
let bad = 0;
for (const [seq, rule] of Object.entries(ruleOf)) {
  const r = workMap.get(rule);
  const f = fill.rows[seq];
  const eq = r[6] === f.loc && r[7] === f.plan && r[8] === f.ev && r[9] === f.status;
  if (!eq) { bad += 1; console.log('MISMATCH', seq, rule); }
}
console.log('fill_vs_matrix', `${Object.keys(ruleOf).length - bad}/${Object.keys(ruleOf).length}`);
