// B02 账目回填整改 r7 —— fill.json 字段级修复（脚本化，改前回读断言 + 改后守恒断言）
// 只改 notes / plan / ev，及「ev 引文更正涉及 loc 同句」的 4 处 loc。
// 不动 status / id / src / tests / 勾选表 CSV。
import fs from 'node:fs';
import crypto from 'node:crypto';

const FILL = 'artifacts/B02/fill.json';
const SNAP = 'artifacts/B02/snapshots/fill-pre-fbfix-r7.json';
const LOG = 'artifacts/B02/fbfix-r7-changes.json';

const raw = fs.readFileSync(FILL, 'utf8');
const snapRaw = fs.readFileSync(SNAP, 'utf8');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
if (sha(raw) !== sha(snapRaw)) { console.error('ABORT: 现 fill.json 与改前快照不一致，疑似并发写'); process.exit(1); }
if (JSON.stringify(JSON.parse(raw), null, 2) + '\n' !== raw) { console.error('ABORT: 往返格式非 2-space，拒绝改写'); process.exit(1); }

const p = JSON.parse(raw);
const before = JSON.parse(snapRaw);
const changes = [];
let guard = 0;
function must(cond, msg) { if (!cond) { console.error('ASSERT FAIL: ' + msg); process.exit(1); } guard++; }
function rec(seq, field, kind, from, to) {
  changes.push({ seq, field, kind, from, to });
}
function replaceOnce(seq, field, from, to, kind) {
  const r = p.rows[seq];
  must(r && typeof r[field] === 'string', `seq ${seq} .${field} 非字符串/不存在`);
  const cnt = r[field].split(from).length - 1;
  must(cnt === 1, `seq ${seq} .${field} [${from}] 出现 ${cnt} 次（须恰 1）`);
  rec(seq, field, kind, from, to);
  r[field] = r[field].replace(from, to);
}

// ============ R1-E02 notes 去重 ============
must(p.notes.length === 25, 'notes 改前须 25');
must(p.notes[21] === p.notes[23], 'notes[21]===notes[23]');
must(p.notes[22] === p.notes[24], 'notes[22]===notes[24]');
const removedNotes = [p.notes[23], p.notes[24]];
p.notes.splice(23, 2);                       // 删除后两组重复（保留 21/22 去重后两条）
rec('（顶层）', 'notes', 'R1-E02 去重', 'notes[23]≡notes[21]、notes[24]≡notes[22]', '删除 notes[23]/[24]，25→23');
must(p.notes.length === 23, 'notes 改后须 23');
must(p.notes[21] === before.notes[21] && p.notes[22] === before.notes[22], '保留的 notes[21]/[22] 须不变');

// ============ R1-E03 34 行 plan 清除历史判定句（B03 r2「完成判定单处承载」先例）============
const flipped = Object.keys(p.rows).filter((s) => ['已实现', '待依赖'].includes(p.rows[s].status));
must(flipped.length === 35, `翻转行数须 35，实 ${flipped.length}`);
const NOISSUE = '1095';
let planChanged = 0;
for (const seq of flipped) {
  const r = p.rows[seq];
  const cnt = (r.plan.match(/判未实现/g) || []).length;
  if (seq === NOISSUE) { must(cnt === 0, 'seq 1095 一审确认无此问题'); continue; }
  must(cnt >= 1, `seq ${seq} plan 无「判未实现」`);
  const old = r.plan;
  if (seq === '13') {
    // 唯一「状态判未实现（不因否定型而豁免）」变体：整段历史判据从句一并清除
    const clause = '当前无代码可验其不存在，状态判未实现（不因否定型而豁免）';
    must(r.plan.endsWith(clause), 'seq 13 历史判定从句尾不匹配');
    r.plan = r.plan.slice(0, -clause.length);
  } else if (seq === '599') {
    // 中段 + 句尾共 2 处，逐处删除后语句连贯（中段「先例判未实现」→「先例」，句尾「。判未实现」→「。」）
    must(r.plan.endsWith('。判未实现'), 'seq 599 句尾不匹配');
    r.plan = r.plan.replace(/判未实现/g, '');
  } else {
    must(r.plan.endsWith('判未实现'), `seq ${seq} 句尾非「判未实现」`);
    r.plan = r.plan.slice(0, -'判未实现'.length);
  }
  must(!r.plan.includes('判未实现'), `seq ${seq} 删后仍有残留`);
  must(r.plan.endsWith('。'), `seq ${seq} 删后语句须以句号收尾（连贯）`);
  rec(seq, 'plan', 'R1-E03 清历史判定句', old.slice(-30), r.plan.slice(-30));
  planChanged++;
}
must(planChanged === 34, `plan 改动须 34 行，实 ${planChanged}`);

// ============ R1-E04 7 处行号 + 2 处措辞 + 1 处 file:line ============
// （a）行号/范围：先实读源码核实的实测行（见报告 §1 的实测行原文）
const evLine = [
  ['1096', 'AccountPanel.vue:15-17', 'AccountPanel.vue:13-15'],          // 三 span 实位 13/14/15
  ['1096', 'repository.js:9-18', 'repository.js:8-18'],                    // 头注实位 8
  ['1044', 'login.js:146-150', 'login.js:145-150'],                         // 首句实位 145
  ['819', 'main.js:102', 'main.js:102-104'],                                // for/qualifyPort/}
  ['811', 'cache-governor.js:45-48', 'cache-governor.js:45-50'],           // 含 49-50 的 } catch / return null
  ['92', 'port-qualification.js:52-61', 'port-qualification.js:52-62'],    // 含 62 的 cooldownClear = true
  ['605', 'refresh.js:1-3', 'refresh.js:2-3'],                             // 引文自第 2 行起
];
for (const [seq, from, to] of evLine) replaceOnce(seq, 'ev', from, to, 'R1-E04 行号/范围');

// loc 同句例外：ev 更正的同一事实在 loc 同一句内亦出现，避免第 5 项「同一事实多处表示且冲突」
const locLine = [
  ['1096', 'AccountPanel.vue:15-17', 'AccountPanel.vue:13-15'],
  ['1096', 'repository.js:9-18', 'repository.js:8-18'],
  ['1044', 'login.js:146-150', 'login.js:145-150'],
];
for (const [seq, from, to] of locLine) replaceOnce(seq, 'loc', from, to, 'R1-E04 loc 同句');

// （b）逐字/措辞
replaceOnce('49', 'ev', '『测连通』', '「测连通」', 'R1-E04 逐字（一审 §1.4(b)）');
replaceOnce('49', 'loc', '『测连通』', '「测连通」', 'R1-E04 loc 同句逐字');
replaceOnce('65', 'ev', '无批量回访入口（605 (1)」',
  '无批量回访入口（605 (1)——调度任务类型负向断言见 refresh 用例）。」', 'R1-E04 行尾截断词/句号');

// （c）无 file:line
replaceOnce('815', 'ev', 'ConnectionBanner.vue check 方法',
  'ConnectionBanner.vue:29-35 check 方法', 'R1-E04 补 file:line（实位 29-35）');

// ============ 改后守恒断言（脚本实测；另由 fbfix-r7-conserve.mjs 独立复核）============
const after = p, b = before;
const seqsA = Object.keys(after.rows).sort().join(','), seqsB = Object.keys(b.rows).sort().join(',');
must(seqsA === seqsB, 'seq 集合守恒');
must(after.rows && Object.keys(after.rows).length === 75, '75 行守恒');
for (const seq of Object.keys(b.rows)) {
  must(after.rows[seq].status === b.rows[seq].status, `seq ${seq} status 守恒`);
  must(after.rows[seq].id === b.rows[seq].id, `seq ${seq} id 守恒`);
  must(after.rows[seq].depends === undefined ? b.rows[seq].depends === undefined
    : JSON.stringify(after.rows[seq].depends) === JSON.stringify(b.rows[seq].depends), `seq ${seq} depends 守恒`);
}
const dist = {};
for (const r of Object.values(after.rows)) dist[r.status] = (dist[r.status] ?? 0) + 1;
must(dist['已实现'] === 22 && dist['待依赖'] === 13 && dist['未实现'] === 36 && dist['不涉及'] === 4,
  '分布守恒 22/13/36/4，实 ' + JSON.stringify(dist));
must(after.notes.length === 23, 'notes 23');
// 未实现行 plan 保留判定句（B03 先例）
let unimplKept = 0;
for (const [seq, r] of Object.entries(after.rows)) {
  if (r.status === '未实现') { must((r.plan.match(/判未实现/g) || []).length === (b.rows[seq].plan.match(/判未实现/g) || []).length, `seq ${seq} 未实现行 plan 须原样`); unimplKept++; }
}
must(unimplKept === 36, '36 未实现行 plan 原样');
// 翻转行 plan 判未实现 = 0
for (const seq of flipped) must(!after.rows[seq].plan.includes('判未实现'), `seq ${seq} 翻转行 plan 残留`);

const out = JSON.stringify(after, null, 2) + '\n';
fs.writeFileSync(FILL, out, 'utf8');
fs.writeFileSync(LOG, JSON.stringify({ beforeSha: sha(snapRaw), afterSha: sha(out),
  removedNotes, planChanged, changeCount: changes.length, changes }, null, 2) + '\n', 'utf8');
console.log('APPLY OK | 断言通过', guard, '条');
console.log('改前 SHA-256', sha(snapRaw));
console.log('改后 SHA-256', sha(out), '| bytes', Buffer.byteLength(out));
console.log('notes 25→23 | plan 改动', planChanged, '行 | 字段改动', changes.length, '处 | 分布', JSON.stringify(dist));
console.log('change log →', LOG);
