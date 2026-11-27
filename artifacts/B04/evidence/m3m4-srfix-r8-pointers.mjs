// B04 · M3+M4 整改 r8 指针扫描器：列出 fill.json 中所有指向本轮改动文件的 :行 指针及其当前落点。
// 用途：改代码后逐条核实 plan/ev 行号仍真落在断言／实现上（r8 硬要求 8）；不校验中文散文，
// 只做「文件存在 + 行在范围内 + 打印该行」的机械核对，判定由人/审核按原件作。
import fs from 'node:fs';

const fill = JSON.parse(fs.readFileSync('artifacts/B04/fill.json', 'utf8'));
const CHANGED = [
  'src/server/crawl/settlement.js',
  'src/server/crawl/counters.js',
  'src/web/dashboard/labels.js',
  'tests/e2e/dashboard/_task-payload.js',
  'tests/integration/crawl/task-routes-round.test.js',
  'tests/integration/crawl/counters-settlement.test.js',
  'tests/unit/crawl/counters.test.js',
];
const RE = /`?([A-Za-z0-9_./-]+\.(?:js|mjs|vue|json|md|csv))[:：](\d+)(?:[—\-](\d+))?`?/g;
const cache = new Map();
function lineOf(rawFile, n) {
  // fill.json 里部分指针是裸文件名（如 `counters.js:14`），按 CHANGED 的唯一后缀解析回真实路径。
  const file = fs.existsSync(rawFile)
    ? rawFile
    : (CHANGED.find((c) => c === rawFile || c.endsWith(`/${rawFile}`)) ?? rawFile);
  if (!cache.has(file)) cache.set(file, fs.readFileSync(file, 'utf8').split('\n'));
  const lines = cache.get(file);
  return { total: lines.length, text: (lines[n - 1] ?? '').trim().slice(0, 130), over: n > lines.length };
}

let hits = 0;
let bad = 0;
for (const [seq, row] of Object.entries(fill.rows)) {
  const text = `${row.loc ?? ''} ${row.plan ?? ''} ${row.ev ?? ''}`;
  for (const m of text.matchAll(RE)) {
    const file = m[1];
    if (!CHANGED.some((c) => c === file || c.endsWith(file) || file.endsWith(c))) continue;
    hits += 1;
    const l = lineOf(file, Number(m[2]));
    if (l.over) bad += 1;
    console.log(`SEQ=${seq} PTR=${file}:${m[2]} TOTAL=${l.total} ${l.over ? 'OVER_EOF' : 'OK'} LINE=${l.text}`);
  }
}
console.log(`POINTER_SCAN hits=${hits} over_eof=${bad}`);
