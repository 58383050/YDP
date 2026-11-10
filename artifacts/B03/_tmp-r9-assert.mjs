import fs from 'node:fs';
const fill = JSON.parse(fs.readFileSync('artifacts/B03/fill.json', 'utf8'));
// B03 G 主行四态 + depends
const g = {}; let dep = 0, depOk = true;
for (const [seq, r] of Object.entries(fill.rows)) {
  if (r.id.startsWith('G-CAND-') && Number(seq) < 1000) {
    g[r.status] = (g[r.status] || 0) + 1;
    if (Array.isArray(r.depends) && r.depends.length) { dep++; if (r.status !== '待依赖') { console.log('非待依赖却有depends', seq); depOk = false; } }
    if (r.status === '待依赖' && (!Array.isArray(r.depends) || !r.depends.length)) { console.log('待依赖无depends', seq); depOk = false; }
  }
}
console.log('B03 G 主行:', JSON.stringify(g), '总', Object.values(g).reduce((a, b) => a + b, 0), '| depends非空', dep, '| 一致:', depOk);
const f = {};
for (const r of Object.values(fill.rows)) f[r.status] = (f[r.status] || 0) + 1;
console.log('fill 196:', JSON.stringify(f), '总', Object.values(f).reduce((a, b) => a + b, 0));
for (const s of ['188', '190']) console.log('seq', s, 'depends:', fill.rows[s].depends === undefined ? '(无键)' : JSON.stringify(fill.rows[s].depends), '状态:', fill.rows[s].status);
// CSV ↔ fill：196 行 loc/ev/status 三列逐字（拍平口径）
const parseLine = line => {
  const cells = []; let cell = ''; let q = false; let i = 0;
  while (i < line.length) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cell += '"'; i += 2; continue; } q = false; i++; continue; } cell += c; i++; continue; }
    if (c === '"') { q = true; i++; continue; }
    if (c === ',') { cells.push(cell); cell = ''; i++; continue; }
    cell += c; i++;
  }
  cells.push(cell); return cells;
};
const flat = s => s.replace(/\n/g, '；');
const lines = fs.readFileSync('artifacts/acceptance/G_需求到新实现_验收矩阵.csv', 'utf8').split('\n');
let cm = 0, cnt = 0;
for (const [seq, r] of Object.entries(fill.rows)) {
  if (!r.id.startsWith('G-CAND-') || Number(seq) > 536) continue;
  const c = parseLine(lines[Number(seq)].replace(/\r$/, ''));
  if (c[0] !== r.id) { cm++; console.log('CSV 错位', seq, c[0], r.id); continue; }
  cnt++;
  if (c[9] !== r.status || c[6] !== flat(r.loc) || c[8] !== flat(r.ev)) { cm++; console.log('CSV MISMATCH seq', seq); }
}
console.log('CSV↔fill: 比对', cnt, 'MISMATCH=' + cm);
// fill ↔ rule-table：196 行 loc/ev/status 逐字（转义感知）
const rows = {};
for (const l of fs.readFileSync('artifacts/B03/rule-table.md', 'utf8').split('\n')) {
  if (!l.startsWith('| ')) continue;
  const cs = l.slice(1, -1).split(/(?<!\\)\|/);
  if (cs.length !== 10 || !/^\d+$/.test(cs[1].trim())) continue;
  rows[cs[1].trim()] = cs;
}
const unesc = s => s.replace(/\\\|/g, '|').replace(/<br>/g, '\n');
let tm = 0;
for (const [seq, r] of Object.entries(fill.rows)) {
  if (Number(seq) > 536) continue;
  const c = rows[seq];
  if (!c) { tm++; console.log('rule-table 缺行', seq); continue; }
  if (unesc(c[6].trim()) !== r.loc || unesc(c[8].trim()) !== r.ev || unesc(c[9].trim()) !== r.status) { tm++; console.log('rule-table MISMATCH seq', seq); }
}
console.log('fill↔rule-table: rows=' + Object.keys(rows).length, 'MISMATCH=' + tm);
