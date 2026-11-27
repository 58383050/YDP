// B04 · M3+M4 整改 r11：指针改动终态复核（证据，只读）。
// 证明三件事：
//   (1) 改动的 7 个指针：改前指针落点(pre-r11 v1) 与 改后指针落点(当前文件) 逐字一致；
//   (2) fill.json 全部 17 个改动文件指针在改后均落在文件范围内（over_eof=0）；
//   (3) 判定字段（status/plan/ev/id/depends/notes）与改前快照逐行相等，只有 loc 变化。
import fs from 'node:fs';

const BH = 'C:/Users/24964/.codebuddy-accounts/codeg-team/workbuddy-intl1/file-history/r275-b04-m3m4-fix-intl1';
const PRE = {
  'src/server/crawl/settlement.js': 'd289f7a454bbd1f2@v1',
  'src/server/crawl/engine.js': '432f1b8a7c32182e@v1',
  'src/server/platform/works/backfill.js': '5e563c0eae7da5c5@v1',
  'src/server/main.js': '65d197d98bdff284@v1',
  'src/server/crawl/task-event-repository.js': '30b2bf6d4b692db3@v1',
};
const resolve = (raw) => {
  if (PRE[raw]) return raw;
  for (const p of Object.keys(PRE)) if (p.endsWith('/' + raw)) return p;
  return null;
};
const lines = (f) => fs.readFileSync(f, 'utf8').split('\n');
const preL = (p) => lines(BH + '/' + PRE[p]);
const curL = (p) => lines(p);

// 7 条改动：seq / 改前 n / 改后 n'  （端点两端 delta 均为 -12）
const EDITS = [
  ['615', 'src/server/crawl/engine.js', 88, 76, 91, 79],
  ['615', 'src/server/crawl/engine.js', 122, 110, 131, 119],
  ['621', 'src/server/crawl/engine.js', 94, 82, 99, 87],
  ['622', 'src/server/crawl/engine.js', 88, 76, 91, 79],
  ['626', 'src/server/crawl/engine.js', 138, 126, null, null],
  ['630', 'src/server/crawl/engine.js', 147, 135, 159, 147],
  ['632', 'src/server/crawl/engine.js', 143, 131, 144, 132],
];
console.log('===== (1) 7 条改动指针：改前落点 vs 改后落点（逐字一致核对）=====');
let ok = 0;
for (const [seq, p, os, ns, oe, ne] of EDITS) {
  const pre = preL(p), cur = curL(p);
  const osTxt = (pre[os - 1] ?? '').trim();
  const nsTxt = (cur[ns - 1] ?? '').trim();
  const startOk = osTxt === nsTxt;
  let endOk = true, oeTxt = '', neTxt = '';
  if (oe != null) {
    oeTxt = (pre[oe - 1] ?? '').trim();
    neTxt = (cur[ne - 1] ?? '').trim();
    endOk = oeTxt === neTxt;
  }
  const good = startOk && endOk;
  if (good) ok += 1;
  console.log(`seq ${seq} ${p}:${os}${oe ? '—' + oe : ''} -> :${ns}${ne ? '—' + ne : ''}  START_EQ=${startOk} END_EQ=${endOk} ${good ? 'OK' : 'FAIL'}`);
  console.log(`   PRE[${os}]= ${osTxt.slice(0, 72)}`);
  console.log(`   CUR[${ns}]= ${nsTxt.slice(0, 72)}`);
  if (oe != null) {
    console.log(`   PRE[${oe}]= ${oeTxt.slice(0, 72)}`);
    console.log(`   CUR[${ne}]= ${neTxt.slice(0, 72)}`);
  }
}
console.log(`BYTE_IDENTICAL ${ok}/7`);

console.log('\n===== (2) 改后全部 17 个改动文件指针 in-range =====');
const fill = JSON.parse(fs.readFileSync('artifacts/B04/fill.json', 'utf8'));
const RE = /`?([A-Za-z0-9_./\\-]+\.(?:js|mjs|cjs|vue))[:：](\d+)(?:[—\-](\d+))?`?/g;
let checked = 0, over = 0;
for (const [seq, row] of Object.entries(fill.rows)) {
  for (const m of (row.loc || '').matchAll(RE)) {
    const p = resolve(m[1]); if (!p) continue;
    const cur = curL(p);
    const n = Number(m[2]), e = m[3] ? Number(m[3]) : null;
    const bad = n > cur.length || (e != null && e > cur.length);
    if (bad) over += 1;
    checked += 1;
    console.log(`seq ${seq} ${m[1]}:${m[2]}${m[3] ? '—' + m[3] : ''}  CUR_TOTAL=${cur.length} ${bad ? 'OVER_EOF' : 'IN_RANGE'}`);
  }
}
console.log(`IN_RANGE_CHECK checked=${checked} over_eof=${over}`);

console.log('\n===== (3) 判定字段守恒（改前快照 vs 改后 fill.json）=====');
const before = JSON.parse(fs.readFileSync('artifacts/B04/evidence/m3m4-srfix-r11-fill-before.json', 'utf8'));
let judgeDiff = 0, locDiff = 0;
for (const k of Object.keys(before.rows)) {
  const b = before.rows[k], a = fill.rows[k];
  for (const f of ['id', 'status', 'plan', 'ev', 'depends']) {
    if (JSON.stringify(b[f]) !== JSON.stringify(a[f])) { judgeDiff += 1; console.log(`FAIL seq ${k} 判定字段 ${f} 变化`); }
  }
  if (b.loc !== a.loc) locDiff += 1;
}
const notesEq = JSON.stringify(before.notes) === JSON.stringify(fill.notes);
console.log(`judge_field_diffs=${judgeDiff} notes_equal=${notesEq} loc_changed_rows=${locDiff} rows=${Object.keys(fill.rows).length}`);
console.log(judgeDiff === 0 && notesEq && over === 0 && ok === 7 ? 'POINTER_FINAL PASS' : 'POINTER_FINAL FAIL');
