// B02 账目回填整改 r8 —— 处置二审 SR3-E01…E03（只动账目层：fill.json + 验收 CSV 的 B02 两行）
// 复用 r7 成熟结构：改前回读断言（哈希==快照 / 2-space 往返 / CSV 写前二次哈希复核）、字面锚唯一性实测、改后守恒断言、changes log。
// 不写 src/tests；不碰共享文件；不自签 PASS（内容层须回一审）。
import fs from 'node:fs';
import crypto from 'node:crypto';

const FILL = 'artifacts/B02/fill.json';
const SNAP_FILL = 'artifacts/B02/snapshots/fill-pre-fbfix-r8.json';
const CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv';
const SNAP_CSV = 'artifacts/B02/snapshots/csv-pre-fbfix-r8.csv';
const LOG = 'artifacts/B02/fbfix-r8-changes.json';

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const raw = fs.readFileSync(FILL, 'utf8');
const snapRaw = fs.readFileSync(SNAP_FILL, 'utf8');
const csvBuf = fs.readFileSync(CSV);
const snapCsvBuf = fs.readFileSync(SNAP_CSV);

let guard = 0;
function must(cond, msg) { if (!cond) { console.error('ASSERT FAIL: ' + msg); process.exit(1); } guard++; }

// ---- 改前回读断言 ----
must(sha(Buffer.from(raw)) === sha(Buffer.from(snapRaw)), '现 fill.json ≠ r8 改前快照，疑似并发写，停');
must(JSON.stringify(JSON.parse(raw), null, 2) + '\n' === raw, 'fill.json 往返格式非 2-space，拒绝改写');
must(csvBuf.equals(snapCsvBuf), '现验收 CSV ≠ r8 改前快照（字节级），写前发现并发写，停并报告');
const csvMtime = fs.statSync(CSV).mtime.toISOString();
console.log('写前门槛 PASS | fill SHA ' + sha(Buffer.from(raw)).slice(0, 12) + ' | CSV SHA ' + sha(csvBuf).slice(0, 12)
  + ' | CSV mtime ' + csvMtime + ' | ' + csvBuf.length + ' B');

const p = JSON.parse(raw);
const before = JSON.parse(snapRaw);
const changes = [];
function rec(where, field, kind, from, to) { changes.push({ where, field, kind, from, to }); }
function replaceOnce(seq, field, from, to, kind) {
  const r = p.rows[seq];
  must(r && typeof r[field] === 'string', `seq ${seq} .${field} 非字符串/不存在`);
  const cnt = r[field].split(from).length - 1;
  must(cnt === 1, `seq ${seq} .${field} [${from}] 出现 ${cnt} 次（须恰 1）`);
  rec(`rows.${seq}`, field, kind, from, to);
  r[field] = r[field].replace(from, to);
}

// ---- 8 个共享文件字面锚（SR3-E03）：在当前源码逐字节实测 COUNT=1 ----
const L = {
  aigate: "const ai = createAiGate({ attributionRepo, applyDecision: review.applyDecision, publish: publishReview });",
  es: "this.es = new EventSource('/api/artist-panel/stream');",
  ports: "for (const port of LIMITS.PORT_CANDIDATES) {",
  server: "const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));",
  console: "console.log(`R275 访问地址: http://${config.host}:${config.port}/`);",
  acct: "<AccountPanel v-else-if=\"route.page === 'platform'\" />",
};
// 按 (文件,字面) 去重后逐个实测
const lits = [
  ['src/server/main.js', L.aigate],
  ['src/server/main.js', L.ports],
  ['src/server/main.js', L.server],
  ['src/server/main.js', L.console],
  ['src/web/main.js', L.es],
  ['src/web/App.vue', L.acct],
];
const uniq = [...new Map(lits.map(([f, l]) => [f + '\u0000' + l, [f, l]])).values()];
for (const [f, l] of uniq) {
  const s = fs.readFileSync(f, 'utf8');
  let n = 0, i = 0; while ((i = s.indexOf(l, i)) >= 0) { n++; i += l.length; }
  must(n === 1, `字面锚 [${l.slice(0, 30)}…] 在 ${f} 命中 ${n} 次（须 1）`);
}
// seq594 注释字面
const s594comment = fs.readFileSync('src/server/main.js', 'utf8');
{
  const lit = '登录 onBound 不再触发补捞（授权身份≠画师目标）';
  let n = 0, i = 0; while ((i = s594comment.indexOf(lit, i)) >= 0) { n++; i += lit.length; }
  must(n === 1, `seq594 注释字面在 src/server/main.js 命中 ${n} 次（须 1）`);
  L.comment = lit;
}

// ================= SR3-E01：seq594 GM-012 整行改判未实现 =================
// 实测结论：D/Y 分支 fetchPosts({}) 未传目标账号、无历史分页（backfill.js:91 / danbooru.js:24 / yandere.js:31），
// GM-012「补入新绑定平台账号的历史作品」未按平台限定，D/Y 侧缺段即整条义务未落地。
must(p.rows['594'].status === '已实现', 'seq594 改前 status 须 已实现');
must(p.rows['594'].loc.includes('main.js:45-46'), 'seq594 改前 loc 须含待消除的裸行号 main.js:45-46');
const OLD_594_LOC = p.rows['594'].loc;
const OLD_594_EV = p.rows['594'].ev;
must(OLD_594_EV.includes('onAccountAdded: (fact) => onArtistAccountBound(fact),'), 'seq594 原 ev 组合根注入证据须在（证据只增不改）');
must(OLD_594_EV.includes('backfill.js:14-16'), 'seq594 原 ev runBackfill 证据须在');

const NEW_594_LOC = [
  '已交付段（绑定补捞骨架，实测）：账号绑定唯一写入路径 repo.addAccount 触发组合根注入 `src/server/main.js` 的「onAccountAdded: (fact) => onArtistAccountBound(fact),」',
  '→ onArtistAccountBound（登录不再触发补捞：`src/server/main.js` 的「登录 onBound 不再触发补捞（授权身份≠画师目标）」注释，授权身份≠画师目标）',
  '→ platformBackfill.runBackfill → admission.admitSourceRecord 逐条准入（backfill.js:2「准入与去重调用 works/admission.js 同一权威实现（594 (1)，无第二套）」，补扫与增量同链同判）；',
  '结果与失败都落 fact-journal；无独立「手工导入历史」通道（backfill.js:3，缺席可证）；',
  '「即使严格筛选也允许历史补扫发现的合格作品纳入」＝同一准入链承载。',
  '缺段（GM-012 核心义务「补入新绑定平台账号的历史作品」未成立，r8 实测 src/server/platform/works/backfill.js:78-91 fetchAccountRecords）：',
  'P 分支 :84 经 fetchProfileAll(targetUid, { cookies, egress }) 取 profile/all 全量 illustIds、:87 fetchIllustRecords(\'P\', targetUid, ...)，目标账号与全量目录链成立；',
  '但 D/Y 分支 :91 `const res = await client.fetchPosts({})` 未传目标账号、未做历史分页——danbooru.js:24 / yandere.js:31 的 fetchPosts({ tags, pid, limit = 20 } = {}) 只按标签/页码/取数上限取单页，',
  '生产调用方未转交 targetUid、无分页循环，取到的不是「新绑定平台账号的历史作品」。',
  'GM-012 未按平台限定 P/D/Y，D/Y 侧缺段即整条义务无承载符号（BATCH_PLAN §6.1 分支 D 乙面不成立）→ 整行改判未实现（不据「应该有」判定；补链属施工，另案）。',
].join('');
const E01_APPEND = [
  '；r8 实测（SR3-E01，以源码为准，不据「应该有」判定）：src/server/platform/works/backfill.js:78-91 fetchAccountRecords(platform, targetUid, authUid)',
  '——P 分支 :84 clients(\'P\').fetchProfileAll(targetUid, { cookies, egress }) 取 profile/all 全量 illustIds、:87 fetchIllustRecords(\'P\', targetUid, ...)，目标账号与全量目录链成立；',
  'D/Y 分支 :91 `const res = await client.fetchPosts({})`，未传目标账号、未做历史分页。',
  'src/server/platform/adapters/danbooru.js:24 与 yandere.js:31 的 fetchPosts({ tags, pid, limit = 20 } = {}) 仅按 tags/pid/limit 取单页，',
  'src/server/platform/adapters/pixiv.js:37 的 fetchProfileAll(uid, { cookies, egress }) 为 P 侧定向；全仓 fetchPosts 生产调用仅 backfill.js:91 一处、未转交 targetUid 且无分页循环。',
  'GM-012「补入新绑定平台账号的历史作品」未按平台限定，D/Y 侧取到的不是新绑定账号的历史作品 → 该正向行为义务无承载符号，',
  '整行由「已实现」改判「未实现」；已交付段证据（组合根注入/onArtistAccountBound/runBackfill 同一准入/fact-journal）保留、不重做。',
].join('');
p.rows['594'].status = '未实现';
p.rows['594'].loc = NEW_594_LOC;
p.rows['594'].ev = OLD_594_EV + E01_APPEND;
rec('rows.594', 'status', 'SR3-E01 整行改判', '已实现', '未实现');
rec('rows.594', 'loc', 'SR3-E01 已交付段/缺段重写（含消除 main.js:45-46 裸行号）', OLD_594_LOC.slice(0, 40) + '…', NEW_594_LOC.slice(0, 40) + '…');
rec('rows.594', 'ev', 'SR3-E01 追加实测+改判说明（证据只增不改）', '（原三段证据保留）', E01_APPEND.slice(0, 40) + '…');

// ================= SR3-E02：四行 待依赖 → 未实现（BATCH_PLAN §6.1 (b) 不成立）=================
const E02_APPEND = [
  '；r8/SR3-E02 改判（证据只增不改）：实测本批可运行交付仅端口池槽位/仲裁机制与后台 Ajax（refresh/backfill 的 background 任务）经池；',
  '前台高清预览/正式下载（图片传输任务）的生产调用链发起方在 B05/B06、本批未建，',
  '即 BATCH_PLAN.md §6.1 L217「(b) 本批已有可运行交付（有生产调用链）」不成立——按同节「不成立时不得写待依赖，只能未实现」，',
  '状态由「待依赖」改判「未实现」；depends（B05/B06）保留作跨批引用登记，不改写为「不涉及」，已交付段证据不变。',
].join('');
for (const seq of ['93', '94', '818', '1084']) {
  must(p.rows[seq].status === '待依赖', `seq ${seq} 改前 status 须 待依赖`);
  must(JSON.stringify(p.rows[seq].depends) === '["B05","B06"]', `seq ${seq} depends 须 B05/B06（保留）`);
  const old = p.rows[seq].ev;
  p.rows[seq].status = '未实现';
  p.rows[seq].ev = old + E02_APPEND;
  rec(`rows.${seq}`, 'status', 'SR3-E02 待依赖→未实现', '待依赖', '未实现');
  rec(`rows.${seq}`, 'ev', 'SR3-E02 追加改判依据（证据只增不改）', '（原证据保留）', E02_APPEND.slice(0, 40) + '…');
}

// ================= SR3-E03：共享文件裸行号 → 唯一 grep 字面锚（loc/ev 同口径）=================
// 9 处裸行号中的 seq594.loc 已在 SR3-E01 重写时消化；其余 8 处如下。
const E03 = [
  ['606', 'loc', 'main.js:69', 'src/server/main.js', L.aigate],
  ['606', 'ev', 'src/server/main.js:69', 'src/server/main.js', L.aigate],
  ['815', 'loc', 'src/web/main.js:27', 'src/web/main.js', L.es],
  ['815', 'ev', 'src/web/main.js:27', 'src/web/main.js', L.es],
  ['819', 'ev', 'src/server/main.js:102-104', 'src/server/main.js', L.ports],
  ['823', 'ev', 'src/server/main.js:222-223', 'src/server/main.js', L.server],
  ['824', 'ev', 'src/server/main.js:223', 'src/server/main.js', L.console],
  ['1099', 'ev', 'src/web/App.vue:10', 'src/web/App.vue', L.acct],
];
for (const [seq, field, from, file, lit] of E03) {
  const to = '`' + file + '` 的「' + lit + '」';
  replaceOnce(seq, field, from, to, 'SR3-E03 共享文件裸行号→唯一字面锚');
}

// ================= 验收 CSV：B02 的 G-CAND-99/100 两行 c7/c9/c10 同步 =================
function parseLine(line) {
  const out = []; let f = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"') { if (line[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { out.push(f); f = ''; }
    else f += ch;
  }
  out.push(f); return out;
}
function csvCell(v) { return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function serializeLine(cells) { return cells.map(csvCell).join(','); }

const bom = csvBuf.toString('utf8').charCodeAt(0) === 0xFEFF ? '\uFEFF' : '';
const body = bom ? csvBuf.toString('utf8').slice(1) : csvBuf.toString('utf8');
must(body.includes('\r\n') && !body.replace(/\r\n/g, '').includes('\n'), '验收 CSV 须 CRLF 换行');
const lines = body.split('\r\n');
const linesBefore = lines.slice();
must(lines.length === 557 && lines[lines.length - 1] === '', 'CSV 拆行须 557（556 行 + 末尾空）');

const CSV_EDITS = {
  'G-CAND-99': {
    c7: '；消费方缺口：图片传输任务发起方（B05 封面/预览、B06 正式原图）未建，本批仅后台 Ajax 经池',
    c9: '；改判依据（r8/SR3-E02）：BATCH_PLAN §6.1 (b) 不成立（本批无前台图片生产调用链），待依赖→未实现，depends 保留',
    c10: '未实现（本批仅池内槽位机制与后台 Ajax 接线可运行；封面/预览/原图传输任务发起方在 B05/B06 未建，按 BATCH_PLAN §6.1 (b) 无生产调用链不得记待依赖；depends 保留作跨批引用登记）',
  },
  'G-CAND-100': {
    c7: '；消费方缺口：前台高清预览/正式下载任务发起方（B05/B06）未建，本批仅后台 Ajax 经池仲裁',
    c9: '；改判依据（r8/SR3-E02）：BATCH_PLAN §6.1 (b) 不成立（本批无前台图片生产调用链），待依赖→未实现，depends 保留',
    c10: '未实现（本批仅池内仲裁机制与后台 Ajax 接线可运行；前台预览/下载任务发起方在 B05/B06 未建，按 BATCH_PLAN §6.1 (b) 无生产调用链不得记待依赖；depends 保留作跨批引用登记）',
  },
};
const csvChangedIdx = [];
for (const [id, e] of Object.entries(CSV_EDITS)) {
  const idxs = lines.map((l, i) => (l.startsWith(id + ',') ? i : -1)).filter((i) => i >= 0);
  must(idxs.length === 1, `CSV 行 ${id} 须恰 1 行，实 ${idxs.length}`);
  const i = idxs[0];
  const cells = parseLine(lines[i]);
  must(cells.length === 10, `CSV 行 ${id} 须 10 列，实 ${cells.length}`);
  must(cells[9].startsWith('待依赖 @B05/@B06'), `CSV 行 ${id} 改前 c10 须 待依赖 @B05/@B06，实 ${cells[9]}`);
  const c7old = cells[6], c9old = cells[8], c10old = cells[9];
  cells[6] = c7old + e.c7;
  cells[8] = c9old + e.c9;
  cells[9] = e.c10;
  lines[i] = serializeLine(cells);
  must(parseLine(lines[i]).length === 10, `CSV 行 ${id} 改后仍须 10 列`);
  csvChangedIdx.push(i);
  rec(`CSV:${id}`, 'c7/c9/c10', 'SR3-E02 状态同步',
    `c10=${c10old}`, `c7+=缺口 / c9+=改判依据 / c10=${e.c10.slice(0, 20)}…`);
}
const csvOut = bom + lines.join('\r\n');
// 他批行零触碰：逐行比较，仅两行变化
const diffIdx = linesBefore.map((l, i) => (l === lines[i] ? -1 : i)).filter((i) => i >= 0);
must(JSON.stringify(diffIdx) === JSON.stringify(csvChangedIdx.slice().sort((a, b) => a - b)),
  `CSV 仅两行可变，实际变化行 ${JSON.stringify(diffIdx)}`);
must(lines.length === linesBefore.length, 'CSV 行数守恒');
must(parseLine(lines[0]).length === 10 || lines[0].startsWith('\uFEFF'), 'CSV 表头/首行结构守恒');

// ================= 改后守恒断言 =================
const a = p, b = before;
const sa = Object.keys(a.rows).sort().join(','), sb = Object.keys(b.rows).sort().join(',');
must(sa === sb && sa.split(',').length === 75, '75 行 seq 集合守恒');
for (const seq of Object.keys(b.rows)) {
  must(a.rows[seq].id === b.rows[seq].id, `seq ${seq} id 守恒`);
  must(JSON.stringify(a.rows[seq].depends) === JSON.stringify(b.rows[seq].depends), `seq ${seq} depends 守恒`);
  must(a.rows[seq].plan === b.rows[seq].plan, `seq ${seq} plan 守恒（本单不改 plan）`);
}
// status 变化仅限 5 行且方向正确
const statusDiff = Object.keys(b.rows).filter((s) => a.rows[s].status !== b.rows[s].status);
must(JSON.stringify(statusDiff.slice().sort()) === JSON.stringify(['1084', '594', '818', '93', '94'].sort()),
  'status 变化须恰 5 行（594/93/94/818/1084），实 ' + JSON.stringify(statusDiff));
// 字段 diff 白名单
const allowedFields = { '594': ['status', 'loc', 'ev'], '93': ['status', 'ev'], '94': ['status', 'ev'],
  '818': ['status', 'ev'], '1084': ['status', 'ev'],
  '606': ['loc', 'ev'], '815': ['loc', 'ev'], '819': ['ev'], '823': ['ev'], '824': ['ev'], '1099': ['ev'] };
for (const seq of Object.keys(b.rows)) {
  for (const f of ['id', 'loc', 'plan', 'ev', 'status', 'depends']) {
    if (JSON.stringify(a.rows[seq][f]) === JSON.stringify(b.rows[seq][f])) continue;
    must((allowedFields[seq] || []).includes(f), `seq ${seq} .${f} 越权变化`);
  }
}
// 分布改后如实统计
const dist = {};
for (const r of Object.values(a.rows)) dist[r.status] = (dist[r.status] ?? 0) + 1;
must(dist['已实现'] === 21 && dist['待依赖'] === 9 && dist['未实现'] === 41 && dist['不涉及'] === 4,
  '分布改后须 21/9/41/4，实 ' + JSON.stringify(dist));
// 全文共享文件裸行号 0 残留（B02 fill.json 内无 G-CAND-514 M4 遗留条目）
const whole = JSON.stringify(a);
must(!/main\.js:\d+|App\.vue:\d+/.test(whole), 'fill.json 内 main.js:/App.vue: 裸行号须 0 残留');
// 字面锚落在改后文本
for (const [seq, field, , , lit] of E03) must(a.rows[seq][field].includes(lit), `seq ${seq} .${field} 改后须含字面锚`);
must(a.rows['594'].loc.includes(L.comment), 'seq594 改后 loc 须含注释字面锚');

// ================= 写出（仅 3 个账目层文件，无 src/tests 写入）=================
const out = JSON.stringify(a, null, 2) + '\n';
fs.writeFileSync(FILL, out, 'utf8');
fs.writeFileSync(CSV, Buffer.from(csvOut, 'utf8'));
fs.writeFileSync(LOG, JSON.stringify({
  beforeFillSha: sha(Buffer.from(snapRaw)), afterFillSha: sha(Buffer.from(out)),
  beforeCsvSha: sha(snapCsvBuf), afterCsvSha: sha(Buffer.from(csvOut, 'utf8')),
  csvMtimeAtWrite: csvMtime, csvChangedIdx, distributionAfter: dist,
  writtenFiles: [FILL, CSV, LOG], srcTestsTouched: false,
  secondReviewReportExists: false,
  changeCount: changes.length, changes,
}, null, 2) + '\n', 'utf8');

console.log('APPLY OK | 断言通过 ' + guard + ' 条');
console.log('fill 改前 ' + sha(Buffer.from(snapRaw)).slice(0, 12) + ' → 改后 ' + sha(Buffer.from(out)).slice(0, 12) + ' | ' + Buffer.byteLength(out) + ' B');
console.log('CSV  改前 ' + sha(snapCsvBuf).slice(0, 12) + ' → 改后 ' + sha(Buffer.from(csvOut, 'utf8')).slice(0, 12) + ' | ' + Buffer.byteLength(csvOut) + ' B | 变化行 ' + JSON.stringify(csvChangedIdx));
console.log('分布改后 ' + JSON.stringify(dist) + ' | 字段改动 ' + changes.length + ' 处 | 裸行号残留 0');
console.log('change log → ' + LOG);
