import fs from 'node:fs';
import path from 'node:path';

const doc = fs.readFileSync('artifacts/B03/fillback-m7-remediation-r7.md', 'utf8');
// 取台账数据行（7 列、seq 数值）
const ledgerRows = [];
for (const l of doc.split('\n')) {
  if (!l.startsWith('| ')) continue;
  const cs = l.slice(1, -1).split(/(?<!\\)\|/).map(s => s.trim());
  if (cs.length !== 7 || !/^\d+$/.test(cs[0])) continue;
  ledgerRows.push(cs);
}
console.log('台账数据行数', ledgerRows.length);

// 抽锚：file:line 或 file:line-line（file 须为仓库内相对路径）
const anchorRe = /([A-Za-z0-9_\-./]+\.(?:js|mjs|cjs|vue|json|sql|csv)):(\d+)(?:-(\d+))?/g;
const keyRe = /[A-Za-z_$][A-Za-z0-9_$]{3,}/g;
const KW = new Set(['then', 'catch', 'return', 'function', 'const', 'typeof', 'undefined', 'string', 'number', 'Integer', 'length', 'includes', 'filter', 'slice', 'find', 'push', 'true', 'false', 'null', 'this', 'next', 'before', 'after', 'data', 'item', 'entry', 'items', 'subjects', 'test', 'assert', 'deep', 'equal', 'status', 'input', 'GET', 'POST', 'PATCH', 'DELETE', 'seq', 'from', 'import', 'export', 'default', 'throw', 'Error', 'badRequest', 'conflict']);

const fileCache = new Map();
const getLines = f => {
  if (!fileCache.has(f)) {
    try { fileCache.set(f, fs.readFileSync(f, 'utf8').split('\n')); }
    catch { fileCache.set(f, null); }
  }
  return fileCache.get(f);
};

let anchors = 0, missFile = [], missLine = [], symChecked = 0, symMiss = [];
const perRow = new Map();
for (const cs of ledgerRows) {
  const seq = cs[0];
  const text = cs.slice(3, 6).join(' ');
  for (const m of text.matchAll(anchorRe)) {
    anchors++;
    const f = m[1], a = Number(m[2]), b = Number(m[3] ?? m[2]);
    const lines = getLines(f);
    const rec = { seq, f, a, b };
    if (!lines) { missFile.push(rec); continue; }
    if (a < 1 || b > lines.length) { missLine.push({ ...rec, total: lines.length }); continue; }
    // 层2：锚附近的「→」右侧符号承载核对——取锚文本中「→」后的首个长标识符
    const seg = text.slice(text.indexOf(m[0]) + m[0].length, text.indexOf(m[0]) + m[0].length + 120);
    const after = seg.split('→')[1] ?? '';
    const syms = (after.match(keyRe) ?? []).filter(s => !KW.has(s) && !/^\d/.test(s));
    if (!syms.length) continue;
    const sym = syms[0];
    symChecked++;
    const zone = lines.slice(Math.max(0, a - 4), Math.min(lines.length, b + 4)).join('\n');
    if (!zone.includes(sym)) {
      // 全文件搜首个命中行
      const hit = lines.findIndex(l => l.includes(sym)) + 1;
      symMiss.push({ ...rec, sym, hit: hit || '全文件0命中' });
    }
  }
}
console.log('锚总数', anchors, '| 文件缺失', missFile.length, '| 行号越界', missLine.length, '| 符号核对', symChecked, '| 符号不承载', symMiss.length);
for (const r of missFile) console.log('MISS-FILE seq', r.seq, r.f + ':' + r.a);
for (const r of missLine) console.log('MISS-LINE seq', r.seq, r.f + ':' + r.a + '-' + r.b, '文件总行', r.total);
for (const r of symMiss) console.log('MISS-SYM seq', r.seq, r.f + ':' + r.a + '-' + r.b, '符号', r.sym, '最近命中行', r.hit);
