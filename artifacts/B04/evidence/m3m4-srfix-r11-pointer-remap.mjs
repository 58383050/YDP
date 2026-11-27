// B04 · M3+M4 整改 r11 行号平移计算器（证据，不写任何文件）。
// 目的：把 fill.json 里落在本轮 5 个改动文件上的 :行 指针，按「r11 逐行 diff」算出新行号。
// 方法：对 v1 备份（pre-r11）与当前文件做 LCS 逐行对齐，得到 old[i] -> new[j] 的映射；
//       对「单指针」和「区间指针的起止行」各自求平移量 delta；
//       - 起点/终点 delta 相同且非 0 → SHIFT（两端同平移，改）
//       - 起止 delta 不同（跨越改动 hunk）→ SPAN（起点锚定行未动，不强改，登记考察）
//       - 两端 delta 皆 0 → KEEP（原位编辑或 hunk 之前，行号不变）
// 只读：fill.json、v1 备份、当前源文件。判定/散文一律不动，这里只算行号。
import fs from 'node:fs';

const BH = 'C:/Users/24964/.codebuddy-accounts/codeg-team/workbuddy-intl1/file-history/r275-b04-m3m4-fix-intl1';
const CHANGED = {
  'src/server/crawl/settlement.js': 'd289f7a454bbd1f2@v1',
  'src/server/crawl/engine.js': '432f1b8a7c32182e@v1',
  'src/server/platform/works/backfill.js': '5e563c0eae7da5c5@v1',
  'src/server/main.js': '65d197d98bdff284@v1',
  'src/server/crawl/task-event-repository.js': '30b2bf6d4b692db3@v1',
};
const resolve = (raw) => {
  if (CHANGED[raw]) return raw;
  for (const p of Object.keys(CHANGED)) if (p.endsWith('/' + raw)) return p;
  return null;
};

// LCS 逐行对齐：返回 map[i] = 对应新行下标（0-based），未对齐（被删/被改）为 null。
function lcsMap(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1)
    for (let j = m - 1; j >= 0; j -= 1)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const map = new Array(n).fill(null);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { map[i] = j; i += 1; j += 1; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i += 1;
    else j += 1;
  }
  return map;
}

// 某 old 行（0-based）应有的平移量：对齐行取 map[i]-i；未对齐行取左右最近对齐行的 delta，
// 左右 delta 不一致（落在增删 hunk 内）→ 返回 null 标记为落在 hunk 内（无字节级对应行）。
function deltaAt(map, i) {
  if (map[i] != null) return map[i] - i;
  let left = null, right = null;
  for (let p = i - 1; p >= 0; p -= 1) if (map[p] != null) { left = map[p] - p; break; }
  for (let q = i + 1; q < map.length; q += 1) if (map[q] != null) { right = map[q] - q; break; }
  if (left == null) left = right;
  if (right == null) right = left;
  return left === right ? left : null;
}

const caches = new Map();
function info(path) {
  if (!caches.has(path)) {
    const pre = fs.readFileSync(BH + '/' + CHANGED[path], 'utf8').split('\n');
    const cur = fs.readFileSync(path, 'utf8').split('\n');
    const map = lcsMap(pre, cur);
    const hunks = [];
    let i = 0;
    while (i < map.length) {
      if (map[i] != null) { i += 1; continue; }
      let s = i;
      while (i < map.length && map[i] == null) i += 1;
      const e = i - 1;
      const before = s > 0 ? map[s - 1] + 1 : 0;
      let after = before;
      if (e + 1 < map.length) after = map[e + 1];
      hunks.push(`old[${s + 1}—${e + 1}] -> new[${before + 1}—${after}] (net=${after - (e + 1)})`);
    }
    caches.set(path, { pre, cur, map, hunks });
  }
  return caches.get(path);
}

console.log('===== r11 逐行 diff：hunk 与平移量来源 =====');
for (const path of Object.keys(CHANGED)) {
  const d = info(path);
  const matched = d.map.filter((x) => x != null).length;
  const lastDelta = (() => { const n = d.map.length; for (let k = n - 1; k >= 0; k -= 1) if (d.map[k] != null) return d.map[k] - k; return 0; })();
  console.log(`${path}: pre=${d.pre.length} cur=${d.cur.length} 对齐行=${matched} hunk后末段delta=${lastDelta}`);
  d.hunks.forEach((h) => console.log('   ' + h));
}

const fill = JSON.parse(fs.readFileSync('artifacts/B04/fill.json', 'utf8'));
const RE = /`?([A-Za-z0-9_./\\-]+\.(?:js|mjs|cjs|vue))[:：](\d+)(?:[—\-](\d+))?`?/g;

console.log('\n===== fill.json 指针逐条 before -> after（区间两端各自求 delta）=====');
let total = 0, shift = 0, keep = 0, span = 0;
const edits = [];
for (const [seq, row] of Object.entries(fill.rows)) {
  for (const field of ['loc', 'plan', 'ev']) {
    const text = row[field] ?? '';
    for (const m of text.matchAll(RE)) {
      const path = resolve(m[1]);
      if (!path) continue;
      total += 1;
      const d = info(path);
      const s = Number(m[2]), e = m[3] ? Number(m[3]) : null;
      const ds = deltaAt(d.map, s - 1);
      const de = e != null ? deltaAt(d.map, e - 1) : ds;
      const ptr = `${m[1]}:${s}${e != null ? '—' + e : ''}`;
      const preTxt = (d.pre[s - 1] ?? '').trim().slice(0, 60);
      if (ds == null || de == null || ds !== de) {
        span += 1;
        console.log(`SEQ=${seq} FIELD=${field} SPAN ${ptr} delta_start=${ds} delta_end=${de} -> 起止跨改动 hunk，起点锚定行不动，不改（登记考察）`);
        console.log(`   起点 PRE[${s}]= ${preTxt}`);
        if (e != null) console.log(`   终点 PRE[${e}]= ${(d.pre[e - 1] ?? '').trim().slice(0, 60)} / CUR 同内容落点需人工按原件判`);
      } else if (ds === 0) {
        keep += 1;
        console.log(`SEQ=${seq} FIELD=${field} KEEP ${ptr} delta=0 (原位编辑或 hunk 之前，行号不变)`);
      } else {
        shift += 1;
        const ns = s + ds, ne = e != null ? e + de : null;
        const to = `${m[1]}:${ns}${ne != null ? '—' + ne : ''}`;
        edits.push({ seq, field, from: ptr, to });
        const curTxt = (d.cur[ns - 1] ?? '').trim().slice(0, 60);
        console.log(`SEQ=${seq} FIELD=${field} SHIFT ${ptr} -> ${to} delta=${ds}`);
        console.log(`   PRE[${s}]= ${preTxt}`);
        console.log(`   CUR[${ns}]= ${curTxt}  (同一行内容，行号平移)`);
      }
    }
  }
}
console.log(`\nPOINTER_REMAP total=${total} shift=${shift} keep=${keep} span=${span}`);
console.log('===== 需改指针清单（只改 loc/ev 的行号 token，判定字段不动）=====');
edits.forEach((x) => console.log(`  seq ${x.seq} ${x.field}: ${x.from} -> ${x.to}`));
