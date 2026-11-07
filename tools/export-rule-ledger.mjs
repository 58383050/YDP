/**
 * 规则账导出器 v2（唯一规则来源：需求包原件目录）。
 *
 * v1 的缺陷（一审 FR-01/FR-02）：只认 rule 字段，导致 PF 121 条、FS 41 条、UI 38 条、效力顺序 12 条
 * 原文为空。v2 改为**整条记录逐字段落账**：不挑字段、不拼含义，原文列 = 该记录除 id 外全部字段的
 * `键: 值` 序列（数组逐项，对象 JSON 化），jsonl 另存完整原始记录以便逐字节复核。
 *
 * 用法：node tools/export-rule-ledger.mjs
 * 产物：
 *   ledger/rules.jsonl          一行一条记录（含 record 原始对象）
 *   ledger/RULE_LEDGER.csv      表格视图，末三列待填
 *   ledger/FORBIDDEN_LEDGER.csv 禁重问索引（DO_NOT_REASK 123 条，单独成账）
 *   ledger/summary.json         计数、源文件哈希、空原文统计
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = '_intake/extracted/R275_D018/02_现行规则原件_已修正';
const OUT = 'ledger';

const FILES = [
  'G_CURRENT_EFFECTIVE_CLEAN.json',
  'GM_F01.json', 'GM_F02.json', 'GM_F03.json', 'GM_F04.json', 'GM_F05.json',
  'GM_F06.json', 'GM_F07.json', 'GM_F08.json', 'GM_F09.json', 'GM_F10.json',
  'GM_F11.json', 'GM_F12.json', 'GM_F13.json', 'GM_F14.json', 'GM_F15.json',
  'PF_CURRENT.json',
  'FS_CURRENT_EFFECTIVE.json',
  'UI_CHOICES_EFFECTIVE.json',
  'GENERAL_LOCKED.json',
  'DOMAIN_LOCKED.json',
  'S_CURRENT.json',
  'RULE_PRECEDENCE_G557.json',
];

const FORBIDDEN = 'DO_NOT_REASK.json';

/** 原文渲染：除 id 外的全部字段，逐字段原样输出；空字符串字段保留键名。 */
function render(record) {
  const parts = [];
  for (const [key, value] of Object.entries(record)) {
    if (key === 'id') continue;
    if (value === null || value === undefined) continue;
    if (Array.isArray(value)) {
      parts.push(`${key}:\n  - ${value.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join('\n  - ')}`);
    } else if (typeof value === 'object') {
      parts.push(`${key}: ${JSON.stringify(value)}`);
    } else {
      parts.push(`${key}: ${String(value)}`);
    }
  }
  return parts.join('\n');
}

const sha = (s) => createHash('sha256').update(s).digest('hex');
const rows = [];
const fileStats = [];
const firstSeen = new Map();

for (const file of FILES) {
  const raw = readFileSync(join(ROOT, file));
  const parsed = JSON.parse(raw.toString('utf8'));
  const entries = Array.isArray(parsed) ? parsed.map((record, i) => [i + 1, record]) : Object.entries(parsed).map(([k, v], i) => [i + 1, { [k]: v }]);
  const fields = new Set();
  for (const [index, record] of entries) {
    const id = record.id ?? null;
    const text = render(record);
    Object.keys(record).forEach((k) => fields.add(k));
    const dupOf = id !== null && firstSeen.has(id) ? firstSeen.get(id) : null;
    if (id !== null && dupOf === null) firstSeen.set(id, `${file}#${String(index)}`);
    rows.push({
      seq: rows.length + 1,
      file,
      index,
      id,
      fields: Object.keys(record),
      record,
      text,
      textSha256: sha(text),
      dup: dupOf !== null,
      dupOf,
    });
  }
  fileStats.push({
    file,
    sha256: sha(raw.toString('utf8')),
    records: entries.length,
    fields: [...fields],
    emptyText: rows.filter((r) => r.file === file && r.text === '').length,
  });
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'rules.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8');

const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
const header = ['序号', '原件文件', '文件内序号', '规则ID', '字段', '原文', '实现位置', '证据', '状态'];
const lines = [header.map(esc).join(',')];
for (const r of rows) {
  lines.push([
    r.seq, r.file, r.index, r.id ?? '', r.fields.join('/'), r.text, '', '',
    r.dup ? `未核（重复记录，同 ${r.dupOf}）` : '未核',
  ].map(esc).join(','));
}
writeFileSync(join(OUT, 'RULE_LEDGER.csv'), '\uFEFF' + lines.join('\r\n') + '\r\n', 'utf8');

// 禁重问索引：单独成账，不混入逐条施工账。
const forbiddenRaw = readFileSync(join(ROOT, FORBIDDEN));
const forbidden = JSON.parse(forbiddenRaw.toString('utf8'));
const known = new Set(rows.map((r) => r.id).filter((x) => x !== null));
/** 引用展开：`GM-094—097` 这类区间展开为区间内每个编号；其余按分隔符切分。仅做字面展开，不推断语义。 */
function refsOf(str) {
  const out = [];
  for (const token of String(str ?? '').split(/[;；,，、\s]+/).filter(Boolean)) {
    const range = token.match(/^([A-Za-z-]+?)-?(\d+)—(\d+)$/);
    if (range) {
      const prefix = range[1].replace(/-$/, '');
      const from = Number(range[2]);
      const to = Number(range[3]);
      for (let i = from; i <= to; i += 1) out.push(`${prefix}-${String(i).padStart(3, '0')}`);
      continue;
    }
    out.push(token);
  }
  return out;
}
const forbidLines = [['序号', '原文', 'refs', '引用展开', '无法在账内解析的编号'].map(esc).join(',')];
forbidden.forEach((rec, i) => {
  const refs = refsOf(rec.refs);
  const missing = refs.filter((r) => !known.has(r));
  forbidLines.push([i + 1, rec.forbidden ?? '', rec.refs ?? '', refs.join(' '), missing.join(' ')].map(esc).join(','));
});
writeFileSync(join(OUT, 'FORBIDDEN_LEDGER.csv'), '\uFEFF' + forbidLines.join('\r\n') + '\r\n', 'utf8');

const summary = {
  source: ROOT,
  files: fileStats,
  records: rows.length,
  uniqueIds: firstSeen.size,
  duplicates: rows.filter((r) => r.dup).length,
  nullIds: rows.filter((r) => r.id === null).length,
  emptyText: rows.filter((r) => r.text === '').length,
  forbiddenRecords: forbidden.length,
};
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(summary, null, 2).slice(0, 1200));
