// B02 整改 r7 —— 结构守恒独立复核（脚本实测，不依赖 apply 脚本的结论）
// 对改前快照逐字段 diff；反向构造断言：报告前缀可逆推回改前哈希、CSV 字节不变。
import fs from 'node:fs';
import crypto from 'node:crypto';

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const read = (p) => fs.readFileSync(p, 'utf8');
let pass = 0, fail = 0;
function ck(name, cond, detail = '') {
  if (cond) { console.log('PASS ' + name + (detail ? ' | ' + detail : '')); pass++; }
  else { console.log('FAIL ' + name + ' | ' + detail); fail++; }
}

const SNAP_FILL = 'artifacts/B02/snapshots/fill-pre-fbfix-r7.json';
const SNAP_CSV = 'artifacts/B02/snapshots/csv-pre-fbfix-r7.csv';
const FILL = 'artifacts/B02/fill.json';
const CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv';
const REPORT = 'artifacts/B02/fillback-report.md';
const REPORT_BEFORE_SHA = 'bfe35d2154908b70c478f834d8630ae2db1717440f5a7fc5a9a007cd5c05aa2c';

const b = JSON.parse(read(SNAP_FILL));
const a = JSON.parse(read(FILL));
const changes = JSON.parse(read('artifacts/B02/fbfix-r7-changes.json'));

// ---- 1 顶层：键集合 / 行集 / id / status / depends 守恒 ----
ck('顶层键集合守恒', JSON.stringify(Object.keys(a)) === JSON.stringify(Object.keys(b)), Object.keys(a).join(','));
const sa = Object.keys(a.rows).sort().join(','), sb = Object.keys(b.rows).sort().join(',');
ck('75 行 seq 集合守恒', sa === sb && sa.split(',').length === 75, sa.split(',').length + ' 行');
let idOk = true, stOk = true, depOk = true;
for (const s of Object.keys(b.rows)) {
  if (a.rows[s].id !== b.rows[s].id) idOk = false;
  if (a.rows[s].status !== b.rows[s].status) stOk = false;
  if (JSON.stringify(a.rows[s].depends) !== JSON.stringify(b.rows[s].depends)) depOk = false;
}
ck('id 逐行守恒', idOk);
ck('status 逐行守恒', stOk);
ck('depends 逐行守恒', depOk);
const dist = {};
for (const r of Object.values(a.rows)) dist[r.status] = (dist[r.status] ?? 0) + 1;
ck('分布守恒 22/13/36/4', dist['已实现'] === 22 && dist['待依赖'] === 13 && dist['未实现'] === 36 && dist['不涉及'] === 4, JSON.stringify(dist));

// ---- 2 逐字段 diff：只允许 notes / plan / ev + 4 处 loc 同句 ----
const allowedLoc = new Set(['49', '1044', '1096']);
const diff = { notes: 0, plan: [], ev: [], loc: [], other: [], status: [], id: [], depends: [] };
for (const s of Object.keys(b.rows)) {
  const ra = a.rows[s], rb = b.rows[s];
  for (const f of ['plan', 'ev', 'loc', 'status', 'id', 'depends']) {
    const x = JSON.stringify(ra[f]), y = JSON.stringify(rb[f]);
    if (x !== y) {
      if (f === 'loc' && !allowedLoc.has(s)) diff.other.push(`seq ${s} .loc 越权`);
      else diff[f].push(s);
    }
  }
}
ck('notes 25→23（仅删 2 重复）', a.notes.length === 23 && b.notes.length === 25
  && JSON.stringify(a.notes) === JSON.stringify(b.notes.slice(0, 23)), `${b.notes.length}→${a.notes.length}`);
ck('plan 仅 34 翻转行变化', diff.plan.length === 34 && diff.plan.every((s) => ['已实现', '待依赖'].includes(a.rows[s].status)), diff.plan.length + ' 行');
ck('plan seq 1095（一审无问题行）原样', a.rows['1095'].plan === b.rows['1095'].plan);
const evEdits = changes.changes.filter((c) => c.field === 'ev').length;
const locEdits = changes.changes.filter((c) => c.field === 'loc').length;
ck('ev 仅 9 行变化 / 10 项编辑（seq1096 单行 2 项）', diff.ev.length === 9 && evEdits === 10,
  diff.ev.length + ' 行 / ' + evEdits + ' 项 / 行 ' + [...new Set(diff.ev)].join(','));
ck('loc 仅 3 行变化 / 4 项编辑（ev 同句例外，seq1096 单行 2 项）',
  diff.loc.length === 3 && diff.loc.every((s) => allowedLoc.has(s)) && locEdits === 4,
  diff.loc.length + ' 行 / ' + locEdits + ' 项 / 行 ' + diff.loc.join(','));
ck('status/id/depends/loc-越权 零变化', diff.other.length === 0 && diff.status.length === 0 && diff.id.length === 0 && diff.depends.length === 0,
  JSON.stringify({ other: diff.other, status: diff.status, id: diff.id, depends: diff.depends }));
ck('非翻转 40 行 plan 原样（含 36 未实现保留判定句）',
  Object.keys(b.rows).filter((s) => !['已实现', '待依赖'].includes(b.rows[s].status)).every((s) => a.rows[s].plan === b.rows[s].plan));
let flipZero = true, unimplKeep = true;
for (const s of Object.keys(b.rows)) {
  if (['已实现', '待依赖'].includes(b.rows[s].status) && a.rows[s].plan.includes('判未实现')) flipZero = false;
  if (b.rows[s].status === '未实现' && (a.rows[s].plan.match(/判未实现/g) || []).length !== (b.rows[s].plan.match(/判未实现/g) || []).length) unimplKeep = false;
}
ck('翻转行 plan「判未实现」= 0（B03 r2 先例）', flipZero);
ck('36 未实现行 plan 判定句保留（按行存废）', unimplKeep);

// ---- 3 改后文本与 change log 的 from/to 一致（反向构造） ----
let logOk = true;
for (const c of changes.changes) {
  if (c.field === 'notes') continue;
  const cur = a.rows[c.seq][c.field];
  const old = b.rows[c.seq][c.field];
  if (!old.includes(c.from) || !cur.includes(c.to)) logOk = false;
}
ck('change log 的 from/to 双向对应改前/改后文本', logOk, changes.changeCount + ' 处');

// ---- 4 CSV 字节守恒（本单零写入） ----
const csvA = fs.readFileSync(CSV), csvB = fs.readFileSync(SNAP_CSV);
ck('CSV 与改前快照逐字节相等（本单未写 CSV）', csvA.equals(csvB),
  `${csvA.length} B / ${sha(csvA).slice(0, 12)}`);
let s = csvA.toString('utf8'); if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
const rows = s.split(/\r\n/).filter((l) => l.length).map((line) => {
  const out = []; let f = '', q = false;
  for (let i = 0; i < line.length; i++) { const ch = line[i];
    if (q) { if (ch === '"') { if (line[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { out.push(f); f = ''; } else f += ch; }
  out.push(f); return out;
});
ck('CSV 结构 556 行 / 10 列 / BOM / CRLF', rows.length === 556 && [...new Set(rows.map((r) => r.length))].join() === '10'
  && csvA.slice(0, 3).toString('hex') === 'efbbbf' && !s.includes('\n\n'), `${rows.length} 行`);
const want = [['G-CAND-09', '未实现'], ['G-CAND-17', '已实现'], ['G-CAND-54', '未实现'], ['G-CAND-65', '未实现'],
['G-CAND-71', '已实现'], ['G-CAND-82', '未实现'], ['G-CAND-94', '未实现'], ['G-CAND-96', '待依赖'],
['G-CAND-97', '已实现'], ['G-CAND-98', '待依赖'], ['G-CAND-99', '待依赖'], ['G-CAND-100', '待依赖'],
['G-CAND-101', '未实现'], ['G-CAND-102', '未实现'], ['G-CAND-103', '未实现'], ['G-CAND-104', '未实现'],
['G-CAND-105', '未实现'], ['G-CAND-106', '未实现'], ['G-CAND-107', '未实现'], ['G-CAND-108', '未实现'],
['G-CAND-109', '未实现'], ['G-CAND-110', '未实现']];
const mis = want.filter(([id, st]) => { const r = rows.find((x) => x[0] === id); return !r || !r[9].startsWith(st); });
ck('B02 22 行 c10 状态与 fill.json 一致、c7/c9 无占位残留', mis.length === 0
  && rows.filter((r) => want.some((w) => w[0] === r[0])).every((r) => !/待新E1设计|未执行|未设计\/未实现\/未验收/.test(r[6] + r[8] + r[9])),
  'mismatch=' + mis.length);

// ---- 5 报告「只增不改 + 2 处计数更正」反向构造断言 ----
const cur = read(REPORT);
const marker = '\n---\n\n## §7 证据边界与并发写披露（整改 r7 追加节，只增不改）';
const idx = cur.indexOf(marker);
ck('报告 §7 追加节唯一且位于文末', idx > 0 && cur.indexOf(marker, idx + 1) === -1 && cur.trimEnd().endsWith('与净变更自述一致。'), 'idx=' + idx);
let prefix = cur.slice(0, idx);
const c41 = 'notes 改动：note 0（原「工程零产品代码」判断已失效）替换为回填轮改判基础；追加两条（新增三列跨批登记、分支 D 适用面提示）。其余 20 条登记类 notes（notes[1..20]）逐字保留。（整改 r7 更正：原追加 4 条中 `notes[21]≡notes[23]`、`notes[22]≡notes[24]` 两组逐字重复已删，净追加 2 条、notes 25→23；详见 `fillback-fix-report-r7.md` §1 R1-E02。）';
const o41 = 'notes 改动：note 0（原「工程零产品代码」判断已失效）替换为回填轮改判基础；追加两条（新增三列跨批登记、分支 D 适用面提示）。其余 19 条登记类 notes 逐字保留。';
const c1224 = '- 移交/不涉及/双重登记/缺件等登记类 notes（原 20 条）逐字保留，未在原文件上追加改写（证据只增不改）。';
const o1224 = '- 移交/不涉及/双重登记/缺件等登记类 notes（原 19 条）逐字保留，未在原文件上追加改写（证据只增不改）。';
ck('§0.3 计数更正存在（20 条）', prefix.includes(c41));
ck('附 计数更正存在（20 条）', prefix.includes(c1224));
prefix = prefix.replace(c41, o41).replace(c1224, o1224);
ck('报告反向构造回改前哈希一致（仅 2 处更正 + 1 追加节）', sha(prefix) === REPORT_BEFORE_SHA,
  'reconstructed=' + sha(prefix).slice(0, 12) + ' want=' + REPORT_BEFORE_SHA.slice(0, 12));
ck('§7 声明「不伪造可复证性 / 并发写披露 / 本单零 CSV 写入」',
  cur.includes('不伪造可复证性') && cur.includes('并发写披露') && cur.includes('唯一 CSV 操作是只读快照'));

// ---- 6 快照哈希链 ----
ck('fill 快照 ≡ 回填轮末态 f70bac01', sha(read(SNAP_FILL)) === 'f70bac01bdb6fe91d6213b4e7619dd5a7123e8f4a50b75f5fe54e6caf96fbf1c');
ck('CSV 快照 3019ae5a', sha(csvB) === '3019ae5af6dc48e52b7259c63a1fa26f090d064ab1e271bfdddf0536fe50017f');
ck('改后 fill.json 239760ba', sha(read(FILL)) === '239760ba7994a978bab4b8423f55159b1dca4f6c0a4a5a0fa4e42754e0bbf841');

console.log(`\nCONSERVE ${fail === 0 ? 'PASS' : 'FAIL'} | ${pass} pass / ${fail} fail`);
if (fail) process.exit(1);
