// B02 整改 r8 —— 结构守恒独立复核（不依赖 apply 脚本结论，逐项对改前快照 / change log 反查）
import fs from 'node:fs';
import crypto from 'node:crypto';

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const read = (p) => fs.readFileSync(p, 'utf8');
let pass = 0, fail = 0;
function ck(name, cond, detail = '') {
  if (cond) { console.log('PASS ' + name + (detail ? ' | ' + detail : '')); pass++; }
  else { console.log('FAIL ' + name + ' | ' + detail); fail++; }
}

const SNAP_FILL = 'artifacts/B02/snapshots/fill-pre-fbfix-r8.json';
const SNAP_CSV = 'artifacts/B02/snapshots/csv-pre-fbfix-r8.csv';
const FILL = 'artifacts/B02/fill.json';
const CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv';
const TABLE = 'artifacts/B02/rule-table.md';
const LOG = 'artifacts/B02/fbfix-r8-changes.json';

const b = JSON.parse(read(SNAP_FILL));
const a = JSON.parse(read(FILL));
const log = JSON.parse(read(LOG));
const csvA = fs.readFileSync(CSV);
const csvB = fs.readFileSync(SNAP_CSV);

// ---- 1 顶层 / 行集 / 结构字段守恒 ----
ck('顶层键集合守恒（batch/rows/notes）', JSON.stringify(Object.keys(a)) === JSON.stringify(Object.keys(b)), Object.keys(a).join(','));
const sa = Object.keys(a.rows).sort().join(','), sb = Object.keys(b.rows).sort().join(',');
ck('75 行 seq 集合守恒', sa === sb && sa.split(',').length === 75, sa.split(',').length + ' 行');
let idOk = true, depOk = true, planOk = true;
for (const s of Object.keys(b.rows)) {
  if (a.rows[s].id !== b.rows[s].id) idOk = false;
  if (JSON.stringify(a.rows[s].depends) !== JSON.stringify(b.rows[s].depends)) depOk = false;
  if (a.rows[s].plan !== b.rows[s].plan) planOk = false;
}
ck('id 逐行守恒', idOk);
ck('depends 逐行守恒（4 行 B05/B06 保留）', depOk);
ck('plan 逐行守恒（本单不改验收计划）', planOk);
ck('notes 逐字守恒（23 条，历史回填轮记录不改）', JSON.stringify(a.notes) === JSON.stringify(b.notes), a.notes.length + ' 条');

// ---- 2 status 变化恰 5 行 + 改后分布如实 ----
const statusDiff = Object.keys(b.rows).filter((s) => a.rows[s].status !== b.rows[s].status);
ck('status 变化恰 5 行（594/93/94/818/1084）',
  JSON.stringify(statusDiff.slice().sort()) === JSON.stringify(['594', '93', '94', '818', '1084'].sort()),
  JSON.stringify(statusDiff));
ck('seq594 已实现→未实现（SR3-E01）', b.rows['594'].status === '已实现' && a.rows['594'].status === '未实现');
ck('93/94/818/1084 待依赖→未实现（SR3-E02）',
  ['93', '94', '818', '1084'].every((s) => b.rows[s].status === '待依赖' && a.rows[s].status === '未实现'));
const dist = {};
for (const r of Object.values(a.rows)) dist[r.status] = (dist[r.status] ?? 0) + 1;
ck('分布改后 21/9/41/4（如实统计）',
  dist['已实现'] === 21 && dist['待依赖'] === 9 && dist['未实现'] === 41 && dist['不涉及'] === 4,
  JSON.stringify(dist));

// ---- 3 字段 diff 白名单（越权零变化）----
const allowed = { '594': ['status', 'loc', 'ev'], '93': ['status', 'ev'], '94': ['status', 'ev'],
  '818': ['status', 'ev'], '1084': ['status', 'ev'], '606': ['loc', 'ev'], '815': ['loc', 'ev'],
  '819': ['ev'], '823': ['ev'], '824': ['ev'], '1099': ['ev'] };
const over = [];
for (const seq of Object.keys(b.rows)) {
  for (const f of ['id', 'loc', 'plan', 'ev', 'status', 'depends']) {
    if (JSON.stringify(a.rows[seq][f]) === JSON.stringify(b.rows[seq][f])) continue;
    if (!(allowed[seq] || []).includes(f)) over.push(`seq ${seq} .${f}`);
  }
}
ck('字段越权变化 0（仅点名 11 行的 status/loc/ev）', over.length === 0, JSON.stringify(over));
const changedSeqs = Object.keys(b.rows).filter((s) => ['loc', 'ev', 'status'].some((f) => JSON.stringify(a.rows[s][f]) !== JSON.stringify(b.rows[s][f])));
ck('变化行恰 11 行', changedSeqs.length === 11, changedSeqs.length + ' 行 ' + changedSeqs.sort().join(','));

// ---- 4 SR3-E01/E02 ev「证据只增不改」可逆（改后 = 改前 + 追加串）----
const E01 = a.rows['594'].ev.slice(b.rows['594'].ev.length);
ck('seq594 ev 追加（改后 === 改前 + 追加串）', a.rows['594'].ev === b.rows['594'].ev + E01 && E01.length > 100,
  '追加 ' + E01.length + ' 字');
ck('seq594 ev 改前三段证据前缀逐字保留',
  a.rows['594'].ev.startsWith(b.rows['594'].ev.slice(0, 60)) && b.rows['594'].ev.includes('backfill.js:14-16'));
let e02AppendOk = true; const appLen = new Set();
for (const s of ['93', '94', '818', '1084']) {
  const ap = a.rows[s].ev.slice(b.rows[s].ev.length);
  appLen.add(ap);
  if (a.rows[s].ev !== b.rows[s].ev + ap || ap.length < 100) e02AppendOk = false;
}
ck('4 行 ev 追加且共用同一改判说明（证据只增不改）', e02AppendOk && appLen.size === 1,
  [...appLen][0].length + ' 字');
// seq594 loc 整段重写：改前含裸行号、改后消除且含注释字面锚
ck('seq594 loc 改前含 main.js:45-46、改后消除', b.rows['594'].loc.includes('main.js:45-46') && !a.rows['594'].loc.includes('main.js:45-46'));
ck('seq594 loc 改后含注释字面锚且如实写「缺段」',
  a.rows['594'].loc.includes('登录 onBound 不再触发补捞（授权身份≠画师目标）') && a.rows['594'].loc.includes('缺段'));

// ---- 5 SR3-E03：8 处 from/to 双向对应 + 字面锚当前源码唯一 ----
const E03 = [
  ['606', 'loc', 'main.js:69', 'src/server/main.js', "const ai = createAiGate({ attributionRepo, applyDecision: review.applyDecision, publish: publishReview });"],
  ['606', 'ev', 'src/server/main.js:69', 'src/server/main.js', "const ai = createAiGate({ attributionRepo, applyDecision: review.applyDecision, publish: publishReview });"],
  ['815', 'loc', 'src/web/main.js:27', 'src/web/main.js', "this.es = new EventSource('/api/artist-panel/stream');"],
  ['815', 'ev', 'src/web/main.js:27', 'src/web/main.js', "this.es = new EventSource('/api/artist-panel/stream');"],
  ['819', 'ev', 'src/server/main.js:102-104', 'src/server/main.js', 'for (const port of LIMITS.PORT_CANDIDATES) {'],
  ['823', 'ev', 'src/server/main.js:222-223', 'src/server/main.js', 'const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));'],
  ['824', 'ev', 'src/server/main.js:223', 'src/server/main.js', 'console.log(`R275 访问地址: http://${config.host}:${config.port}/`);'],
  ['1099', 'ev', 'src/web/App.vue:10', 'src/web/App.vue', "<AccountPanel v-else-if=\"route.page === 'platform'\" />"],
];
let e03Ok = true;
for (const [seq, field, from, file, lit] of E03) {
  const to = '`' + file + '` 的「' + lit + '」';
  if (b.rows[seq][field].split(from).length - 1 !== 1) e03Ok = false;
  if (a.rows[seq][field] !== b.rows[seq][field].replace(from, to)) e03Ok = false;
}
ck('8 处裸行号 from 恰 1 次、改后 === 改前.replace(from,to)', e03Ok);
// loc/ev 同口径：同一事实两侧都是「文件 的「字面」」，都不留行号
let sameStyle = true;
for (const [seq, field] of [['606', 'loc'], ['606', 'ev'], ['815', 'loc'], ['815', 'ev']]) {
  if (/main\.js:\d+/.test(a.rows[seq][field]) || !a.rows[seq][field].includes(' 的「')) sameStyle = false;
}
ck('loc/ev 同口径（606/815 两侧均改字面锚、无行号）', sameStyle);
// 全文 0 残留
ck('fill.json 内 main.js:/App.vue: 裸行号 0 残留', !/main\.js:\d+|App\.vue:\d+/.test(JSON.stringify(a)));
// 字面锚当前源码唯一命中
const lits = [
  ['src/server/main.js', "const ai = createAiGate({ attributionRepo, applyDecision: review.applyDecision, publish: publishReview });"],
  ['src/server/main.js', 'for (const port of LIMITS.PORT_CANDIDATES) {'],
  ['src/server/main.js', 'const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));'],
  ['src/server/main.js', 'console.log(`R275 访问地址: http://${config.host}:${config.port}/`);'],
  ['src/web/main.js', "this.es = new EventSource('/api/artist-panel/stream');"],
  ['src/web/App.vue', "<AccountPanel v-else-if=\"route.page === 'platform'\" />"],
  ['src/server/main.js', '登录 onBound 不再触发补捞（授权身份≠画师目标）'],
];
let litOk = true;
for (const [f, l] of lits) {
  const s = read(f); let n = 0, i = 0; while ((i = s.indexOf(l, i)) >= 0) { n++; i += l.length; }
  if (n !== 1) { litOk = false; console.log('  字面锚非唯一: ' + f + ' n=' + n + ' ' + l.slice(0, 20)); }
}
ck('7 个字面锚在当前源码各 COUNT=1', litOk);

// ---- 6 CSV：结构 / 仅 2 行变化 / 仅 c7 c9 c10 变 / 他批零触碰 ----
const parseLine = (line) => {
  const out = []; let f = '', q = false;
  for (let i = 0; i < line.length; i++) { const ch = line[i];
    if (q) { if (ch === '"') { if (line[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { out.push(f); f = ''; } else f += ch; }
  out.push(f); return out;
};
const stripBom = (s) => (s.charCodeAt(0) === 0xFEFF ? s.slice(1) : s);
const linesA = stripBom(csvA.toString('utf8')).split('\r\n');
const linesB = stripBom(csvB.toString('utf8')).split('\r\n');
ck('CSV 结构 556 行 / 10 列 / BOM / CRLF',
  linesA.length === 557 && csvA.slice(0, 3).toString('hex') === 'efbbbf'
  && [...new Set(linesA.filter(Boolean).map((l) => parseLine(l).length))].join() === '10',
  linesA.length + ' 拆行');
const diffIdx = linesB.map((l, i) => (l === linesA[i] ? -1 : i)).filter((i) => i >= 0);
ck('CSV 仅 2 行字节变化（[93,94] = line 94/95）',
  JSON.stringify(diffIdx) === JSON.stringify([93, 94]), JSON.stringify(diffIdx));
ck('他批行零触碰（其余 554 行逐字节相等）', linesA.length === linesB.length
  && linesB.every((l, i) => i === 93 || i === 94 ? true : l === linesA[i]));
let colOk = true;
for (const i of diffIdx) {
  const ca = parseLine(linesA[i]), cb = parseLine(linesB[i]);
  if (ca.length !== 10 || cb.length !== 10) colOk = false;
  for (const j of [0, 1, 2, 3, 4, 5, 7]) if (ca[j] !== cb[j]) colOk = false;   // 不变列
  for (const j of [6, 8, 9]) if (ca[j] === cb[j]) colOk = false;                  // 变化列
  if (!ca[9].startsWith('未实现（') || !cb[9].startsWith('待依赖 @B05/@B06')) colOk = false;
}
ck('变化行仅 c7/c9/c10 变、c0-c5/c7 守恒、c10 待依赖→未实现', colOk);
// B02 22 行 c10 与 fill.json 一致
const want = [['G-CAND-09', '未实现'], ['G-CAND-17', '已实现'], ['G-CAND-54', '未实现'], ['G-CAND-65', '未实现'],
['G-CAND-71', '已实现'], ['G-CAND-82', '未实现'], ['G-CAND-94', '未实现'], ['G-CAND-96', '待依赖'],
['G-CAND-97', '已实现'], ['G-CAND-98', '待依赖'], ['G-CAND-99', '未实现'], ['G-CAND-100', '未实现'],
['G-CAND-101', '未实现'], ['G-CAND-102', '未实现'], ['G-CAND-103', '未实现'], ['G-CAND-104', '未实现'],
['G-CAND-105', '未实现'], ['G-CAND-106', '未实现'], ['G-CAND-107', '未实现'], ['G-CAND-108', '未实现'],
['G-CAND-109', '未实现'], ['G-CAND-110', '未实现']];
const rowsA = linesA.filter(Boolean).map(parseLine);
const mis = want.filter(([id, st]) => { const r = rowsA.find((x) => x[0] === id); return !r || !r[9].startsWith(st); });
ck('B02 22 行 c10 状态与改判一致（99/100 现为未实现）', mis.length === 0, 'mismatch=' + mis.length);
// seq818/1084 无同 ID CSV 行（派单判断复核）
ck('seq818(GM-188)/1084(R09-IMAGE-SHARED-03) 无同 ID CSV 行（故只在 fill/派生表改判）',
  !rowsA.some((r) => r[0] === 'GM-188' || r[0] === 'R09-IMAGE-SHARED-03'));

// ---- 7 哈希链 / 写入清单 / 派生表 ----
ck('fill 改前快照 ≡ r8 快照 239760ba', sha(fs.readFileSync(SNAP_FILL)) === '239760ba7994a978bab4b8423f55159b1dca4f6c0a4a5a0fa4e42754e0bbf841');
ck('CSV 改前快照 ≡ r8 快照 e237c998', sha(csvB) === 'e237c998cc8788a974e4f5c90539d69a242d96eaecf1fdf030e80a563583dd0e');
ck('改后 fill/CSV 哈希与 change log 一致',
  sha(fs.readFileSync(FILL)) === log.afterFillSha && sha(csvA) === log.afterCsvSha);
ck('改前哈希链与 change log 一致',
  log.beforeFillSha === sha(fs.readFileSync(SNAP_FILL)) && log.beforeCsvSha === sha(csvB));
ck('写入文件恰 3 个账目层文件、srcTestsTouched=false',
  JSON.stringify(log.writtenFiles) === JSON.stringify([FILL, CSV, LOG]) && log.srcTestsTouched === false,
  log.writtenFiles.join(','));
// rule-table.md 由 fill.json 确定性派生：状态列与 fill 分布一致
const tableTxt = read(TABLE);
const tblStat = {};
for (const line of tableTxt.split('\n')) {
  const m = /\|\s*(\d+)\s*\|/.exec(line);
  if (!m) continue;
  const cells = line.split('|');
  const st = (cells[cells.length - 2] || '').trim();
  tblStat[st] = (tblStat[st] ?? 0) + 1;
}
ck('派生表 rule-table.md 状态分布 = fill 21/9/41/4',
  tblStat['已实现'] === 21 && tblStat['待依赖'] === 9 && tblStat['未实现'] === 41 && tblStat['不涉及'] === 4,
  JSON.stringify(tblStat));
ck('change log 声明指定二审报告不存在（证据边界披露）', log.secondReviewReportExists === false);

console.log(`\nCONSERVE ${fail === 0 ? 'PASS' : 'FAIL'} | ${pass} pass / ${fail} fail`);
if (fail) process.exit(1);
