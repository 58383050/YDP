// B04 · M3+M4 整改 r11 指针重扫器（沿用 r8 `m3m4-srfix-r8-pointers.mjs` 口径）：
//   机械核对「文件存在 + 行在范围内 + 打印该行」，不解析中文散文；判定由人/审核按原件作。
//   r11 额外做一件事：对每个指针同时打印「改前（pre-r11 v1 备份）该行」与「改后（当前）该行」，
//   以便人工核对 r11 的行平移是否让某个指针落到不同内容上；脚本只输出、不改任何文件。
import fs from 'node:fs';

const BH = 'C:/Users/24964/.codebuddy-accounts/codeg-team/workbuddy-intl1/file-history/r275-b04-m3m4-fix-intl1';
const CHANGED = {
  'src/server/crawl/settlement.js': 'd289f7a454bbd1f2@v1',
  'src/server/crawl/engine.js': '432f1b8a7c32182e@v1',
  'src/server/platform/works/backfill.js': '5e563c0eae7da5c5@v1',
  'src/server/main.js': '65d197d98bdff284@v1',
  'src/server/crawl/task-event-repository.js': '30b2bf6d4b692db3@v1',
};
// 指针里出现过的裸文件名 -> 真实路径（与 r8 CHANGED 后缀解析同口径）
const resolve = (raw) => {
  if (CHANGED[raw]) return raw;
  for (const p of Object.keys(CHANGED)) if (p.endsWith('/' + raw)) return p;
  return null;
};
const preCache = new Map();
const preLines = (path) => {
  if (!preCache.has(path)) preCache.set(path, fs.readFileSync(BH + '/' + CHANGED[path], 'utf8').split('\n'));
  return preCache.get(path);
};
const curCache = new Map();
const curLines = (path) => {
  if (!curCache.has(path)) curCache.set(path, fs.readFileSync(path, 'utf8').split('\n'));
  return curCache.get(path);
};

const fill = JSON.parse(fs.readFileSync('artifacts/B04/fill.json', 'utf8'));
// 匹配 file:N 或 file:N—M，文件名含完整路径或裸名；只认 js/mjs/vue/cjs
const RE = /`?([A-Za-z0-9_./\\-]+\.(?:js|mjs|cjs|vue))[:：](\d+)(?:[—\-](\d+))?`?/g;

let hits = 0, over = 0, drift = 0;
for (const [seq, row] of Object.entries(fill.rows)) {
  for (const field of ['loc', 'plan', 'ev']) {
    const text = row[field] ?? '';
    for (const m of text.matchAll(RE)) {
      const path = resolve(m[1]);
      if (!path) continue;
      hits += 1;
      const n = Number(m[2]);
      const pre = preLines(path);
      const cur = curLines(path);
      const preTxt = (pre[n - 1] ?? '').trim().slice(0, 110);
      const curTxt = (cur[n - 1] ?? '').trim().slice(0, 110);
      const overEof = n > cur.length;
      if (overEof) over += 1;
      const changed = preTxt !== curTxt;
      if (changed) drift += 1;
      console.log(
        `SEQ=${seq} FIELD=${field} PTR=${m[1]}:${m[2]}${m[3] ? '—' + m[3] : ''} ` +
        `PRELEN=${pre.length} CURLEN=${cur.length} ${overEof ? 'OVER_EOF' : 'IN_RANGE'} ` +
        `${changed ? 'LINE_CHANGED' : 'LINE_SAME'}`,
      );
      console.log(`   PRE[${n}]= ${preTxt}`);
      console.log(`   CUR[${n}]= ${curTxt}`);
    }
  }
}
console.log(`POINTER_SCAN hits=${hits} over_eof=${over} line_changed=${drift}`);
