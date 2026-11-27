// B04 · M3+M4 整改 r11：对 artifacts/B04/fill.json 只改 7 个 loc 指针行号 token。
// 硬约束自证：
//   - 只做 6 组字符串替换（其中 1 组命中 2 处 → 共 7 个 token），逐组断言命中数；
//   - 写回后，把「新 token 反替换回旧 token」应逐字节等于改前快照（证明无其它字节变化）；
//   - 解析 JSON 逐行断言：所有判定字段（status/plan/ev/id/depends/notes）与改前完全相等；
//   - 只有 loc 字段变化，且每处变化恰为 1 个行号 token。
import fs from 'node:fs';

const PATH = 'artifacts/B04/fill.json';
const BEFORE = 'artifacts/B04/evidence/m3m4-srfix-r11-fill-before.json';
const before = fs.readFileSync(BEFORE, 'utf8');
let text = fs.readFileSync(PATH, 'utf8');
if (text !== before) { console.log('FAIL: 当前 fill.json 与改前快照不一致，停止'); process.exit(1); }

// [old, new, 期望命中数]；端点两端同平移 -12，内容逐字一致见 pointer-remap.txt
const REPL = [
  ['src/server/crawl/engine.js:88—91', 'src/server/crawl/engine.js:76—79', 2],
  ['engine.js:122—131', 'engine.js:110—119', 1],
  ['src/server/crawl/engine.js:94—99', 'src/server/crawl/engine.js:82—87', 1],
  ['src/server/crawl/engine.js:138', 'src/server/crawl/engine.js:126', 1],
  ['src/server/crawl/engine.js:147—159', 'src/server/crawl/engine.js:135—147', 1],
  ['src/server/crawl/engine.js:143—144', 'src/server/crawl/engine.js:131—132', 1],
];

function countOf(s, sub) { let c = 0, i = 0; while ((i = s.indexOf(sub, i)) >= 0) { c += 1; i += sub.length; } return c; }

console.log('===== 逐条替换（改前 -> 改后）=====');
let total = 0;
for (const [o, n, expect] of REPL) {
  const c = countOf(text, o);
  if (c !== expect) { console.log(`FAIL: "${o}" 命中 ${c} 次，期望 ${expect}`); process.exit(1); }
  text = text.split(o).join(n);
  const after = countOf(text, n);
  console.log(`  ${c} x  ${o}  ->  ${n}   (改后新值 ${after} 处)`);
  total += c;
}
if (total !== 7) { console.log(`FAIL: 共替换 ${total} 个 token，期望 7`); process.exit(1); }

// 字节级自证：新 token 反替换回旧 token 必须逐字节还原改前快照
let reverse = text;
for (const [o, n] of REPL) reverse = reverse.split(n).join(o);
if (reverse !== before) { console.log('FAIL: 反替换后与改前快照字节不一致（有额外改动）'); process.exit(1); }
console.log(`BYTE_SELFCHECK reverse==before OK  tokens_changed=${total}`);

// JSON 结构自证
const jb = JSON.parse(before), ja = JSON.parse(text);
const keysB = Object.keys(jb.rows), keysA = Object.keys(ja.rows);
if (keysB.length !== keysA.length || keysB.some((k, i) => k !== keysA[i])) { console.log('FAIL: rows 键集合/顺序变化'); process.exit(1); }
if (JSON.stringify(jb.notes) !== JSON.stringify(ja.notes) || jb.batch !== ja.batch) { console.log('FAIL: batch/notes 变化'); process.exit(1); }
let locChanged = 0;
const changed = [];
for (const k of keysB) {
  const rb = jb.rows[k], ra = ja.rows[k];
  for (const f of ['id', 'status', 'plan', 'ev', 'depends']) {
    if (JSON.stringify(rb[f]) !== JSON.stringify(ra[f])) { console.log(`FAIL: seq ${k} 判定字段 ${f} 变化`); process.exit(1); }
  }
  if (rb.loc !== ra.loc) { locChanged += 1; changed.push(`seq ${k}`); }
}
console.log(`JSON_SELFCHECK rows=${keysA.length} 判定字段全部未变 loc_changed_rows=${locChanged} (${changed.join(', ')})`);

fs.writeFileSync(PATH, text, 'utf8');
console.log('WRITE_OK ' + PATH);
console.log('POINTER_EDITS_DONE tokens=7 rows=' + locChanged);
