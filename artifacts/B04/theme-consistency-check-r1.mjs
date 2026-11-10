#!/usr/bin/env node
// 一次性机械自检（B04 整改 r1，证据归档用，不入 tools/，不改 tools/）：
// 输入：ledger/rules.jsonl（只读，取原文）+ artifacts/B04/fill.json（取 loc/plan）
// 目的：(A) 逐行同题粗筛——本行原文的强主题词是否在本行 loc/plan 中出现；
//       (B) 错位检测——本行 loc/plan 若命中的是别的规则的辨识词（选择码/G 编号/引号字面/数字+单位/79xx）
//           多于自身，则怀疑整行判定错配（SR-B03 类问题）。
// 结论仍需人工逐条确认，脚本不替代审核。
// 用法：node artifacts/B04/theme-consistency-check-r1.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const fill = JSON.parse(readFileSync('artifacts/B04/fill.json', 'utf8'));
const plan = JSON.parse(readFileSync('ledger/BATCH_PLAN.json', 'utf8'));
const ledger = readFileSync('ledger/rules.jsonl', 'utf8')
  .split('\n')
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));
const bySeq = new Map(ledger.map((r) => [r.seq, r]));
const seqs = plan.assignments
  .filter((a) => a.batch === 'B04')
  .map((a) => a.seq)
  .sort((x, y) => x - y);

const lc = (s) => String(s ?? '').toLowerCase();

// 泛用域名词（同题粗筛用，不参与错位检测）
const DOMAIN = [
  '端口', '节点', '出口', '限流', '退避', '冷却', '排序', '原位', '展开', '折叠', '卡片',
  '刷新', '可见', '过期', '心跳', '事件', '滚动', '筛选', '下载', '抓取', '收录', '入库', '去重',
  '重扫', '补漏', '任务', '轮次', '画师', '来源', '缓存', '封面', '日志', '权限', '脱敏', '仪表盘',
  '首屏', '统计', '计数', '保留', '重试', '探活', '切换', '路由', '账号', '作品', '图片', '搜索',
  '分页', '运行中', '空闲', '失败', '恢复', '排队', '在途', '动画', '缓动', '过渡', '截图',
  '预览', '演示', '登记', '验收', '导出', '分栏', '提示', 'html',
];

// 辨识词（错位检测用）：选择码、G/GM 编号、引号字面、数字+单位、79xx 端口号
function identTokens(text, withQuotes = true) {
  const t = String(text ?? '');
  const out = new Set();
  for (const m of t.matchAll(/\b([A-Z]{2}\d{2})(?==|[｜\s]|$)/g)) out.add(m[1]);
  for (const m of t.matchAll(/\b(G-CAND-\d+|GM-\d+|FS-?\d+|PF-?\d+)\b/g)) out.add(m[1]);
  if (withQuotes) for (const m of t.matchAll(/[“「]([^”」]{2,16})[”」]/g)) out.add(m[1]);
  for (const m of t.matchAll(/(\d+(?:\.\d+)?)\s*(分钟|小时|张|个|次|页|条|列|行|秒|口|项)/g)) out.add(m[1] + m[2]);
  for (const m of t.matchAll(/79\d{2}/g)) out.add(m[0]);
  return out;
}
const domainTokens = (text) => new Set(DOMAIN.filter((d) => lc(text).includes(lc(d))));

const rows = [];
for (const seq of seqs) {
  const r = bySeq.get(seq);
  const f = fill.rows?.[String(seq)];
  if (!r || !f) {
    rows.push({ seq, id: r?.id ?? '—', missing: true, domHit: 0, identHit: 0, ident: 0 });
    continue;
  }
  const hay = lc(`${f.loc} ${f.plan}`);
  const domHit = [...domainTokens(r.text)].filter((k) => hay.includes(lc(k))).length;
  const ids = [...identTokens(r.text)];
  const identHit = ids.filter((k) => hay.includes(lc(k))).length;
  rows.push({ seq, id: r.id, missing: false, domHit, identHit, ident: ids.length, identList: ids });
}

const suspects = rows.filter((r) => r.missing || (r.domHit === 0 && r.identHit === 0));

// 错位检测：只用辨识词
const identOf = new Map(seqs.map((s) => [s, [...identTokens(bySeq.get(s)?.text, false)]]));
const shift = [];
for (const r of rows) {
  if (r.missing) continue;
  const f = fill.rows[String(r.seq)];
  const hay = lc(`${f.loc} ${f.plan}`);
  const own = r.identHit;
  let best = { seq: null, score: -1, hit: [] };
  for (const s of seqs) {
    if (s === r.seq) continue;
    const hit = identOf.get(s).filter((k) => hay.includes(lc(k)));
    if (hit.length > best.score) best = { seq: s, score: hit.length, hit };
  }
  if (best.score >= 2 && best.score > own) shift.push({ seq: r.seq, id: r.id, own, best });
}

const L = [];
L.push('# B04 主题一致性机械自检（r1）');
L.push('');
L.push(`- 批次行数：${seqs.length}`);
L.push('- 原文来源：`ledger/rules.jsonl`（只读）；判定来源：`artifacts/B04/fill.json`');
L.push('- 判定法 A（同题粗筛）：原文抽强主题词（选择码/PT·MP·NH·SC·PG 编号/G·GM 编号/引号字面/数字+单位/79xx 端口号/域名词表），与本行 loc+plan 比对；两类命中全为 0 判「疑似不匹配」。');
L.push('- 判定法 B（错位检测）：只用辨识词，比较本行文本对自身原文与他行的命中数；他行 ≥2 且高于自身即列出（SR-B03 类整行错配会在此暴露）。');
L.push('');
L.push('## A 同题粗筛');
L.push('');
L.push(`- 疑似不匹配：${suspects.length}`);
L.push('');
if (suspects.length) {
  L.push('| seq | 规则ID | 域词命中 | 辨识词命中 |');
  L.push('|---:|---|---:|---:|');
  for (const s of suspects) L.push(`| ${s.seq} | ${s.id} | ${s.domHit ?? 0} | ${s.identHit ?? 0} |`);
  L.push('');
}
L.push('## B 错位检测');
L.push('');
L.push(`- 触发条数：${shift.length}`);
L.push('');
if (shift.length) {
  L.push('| seq | 规则ID | 自身命中 | 最高他行命中 | 他行 seq | 命中词 |');
  L.push('|---:|---|---:|---:|---:|---|');
  for (const s of shift) L.push(`| ${s.seq} | ${s.id} | ${s.own} | ${s.best.score} | ${s.best.seq} | ${s.best.hit.join('、')} |`);
  L.push('');
}
L.push('## 命中分布（域词命中数 → 行数）');
const dist = {};
for (const r of rows) dist[r.domHit] = (dist[r.domHit] ?? 0) + 1;
for (const k of Object.keys(dist).sort((a, b) => a - b)) L.push(`- ${k}：${dist[k]}`);
L.push('');
writeFileSync('artifacts/B04/theme-consistency-check-r1.out.md', L.join('\n'), 'utf8');
console.log(L.join('\n'));
console.log(`SUSPECTS_A=${suspects.length} SUSPECTS_B=${shift.length} ROWS=${seqs.length}`);
