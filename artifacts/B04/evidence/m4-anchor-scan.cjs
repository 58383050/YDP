// M4 记账二审整改 r1 · E03 交付物：只读锚点校验脚本（v2）。
// 断言 fill.json / m4-report.md 等文本中所有 labels.js 行号锚点与源码一致。
// 支持的锚点写法（同一行内按「最近文件名」判定归属）：
//   1) `labels.js:N` `SYM`            —— 文件名＋行号＋符号
//   2) `labels.js:N/M` `SYM_A`/`SYM_B` —— 一行多锚点
//   3) `:N` `SYM`                      —— 省略文件名（最近一次出现的文件名是 labels.js 时）
//   4) `SYM:N`                         —— 符号优先
// 校验口径：SYM 在 labels.js 的实际定义行（export const/function 或对象字面量键）必须等于 N。
// 说明性对照行（含「→」，如「锚点修正清单」）不视为现状锚点，跳过。
// 用法：node m4-anchor-scan.cjs [file...]（默认 artifacts/B04/fill.json）
// 只读：不写任何文件。末行 ANCHORS OK n=<计数> 或 ANCHORS FAIL 及明细。
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const repo = path.resolve(__dirname, '..', '..', '..');
const labelsPath = path.join(repo, 'src', 'web', 'dashboard', 'labels.js');
const labelsLines = fs.readFileSync(labelsPath, 'utf8').split('\n');

// 符号 -> 定义行（export 声明优先，其次对象字面量键）
const symLine = new Map();
labelsLines.forEach((line, i) => {
  let m = line.match(/^export (?:const|function) ([A-Za-z_$][\w$]*)/);
  if (!m) m = line.match(/^\s{2}([A-Za-z_$][\w$]*)\s*:/);
  if (m && !symLine.has(m[1])) symLine.set(m[1], i + 1);
});

const FILE_RE = /[A-Za-z0-9_\-./\\]+\.(?:js|mjs|cjs|vue|css|scss|md|json)/g;
const base = (f) => f.replace(/\\/g, '/').split('/').pop();
const SYMS = '(?:`[A-Za-z_$][\\w$]*`(?:\\s*\\/\\s*)?)+';

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [path.join(repo, 'artifacts', 'B04', 'fill.json')];

const anchors = [];
for (const file of files) {
  const abs = path.isAbsolute(file) ? file : path.join(repo, file);
  const raw = fs.readFileSync(abs, 'utf8');
  let rows;
  try {
    const j = JSON.parse(raw);
    rows = Object.entries(j.rows || {}).map(([seq, r]) => ({ seq, text: `${r.loc || ''}\n${r.plan || ''}\n${r.ev || ''}` }));
  } catch {
    rows = [{ seq: path.basename(abs), text: raw }];
  }
  for (const { seq, text } of rows) {
    for (const line of text.split('\n')) {
      if (line.includes('→')) continue; // 说明性对照（旧→新），非现状锚点
      const tokens = [...line.matchAll(FILE_RE)].map((m) => ({ idx: m.index, base: base(m[0]) }));
      const nearest = (pos) => {
        let found = null;
        for (const t of tokens) if (t.idx < pos) found = t;
        return found;
      };
      for (const m of line.matchAll(new RegExp('`(?:[A-Za-z0-9_\\-./\\\\]*\\/)?labels\\.js:(\\d+(?:\\/\\d+)*)`\\s*(' + SYMS + ')', 'g'))) {
        const nums = m[1].split('/').map(Number);
        const syms = [...m[2].matchAll(/`([A-Za-z_$][\w$]*)`/g)].map((x) => x[1]);
        syms.forEach((sym, i) => anchors.push({ seq, sym, line: nums[i] ?? nums[0], where: `labels.js:${m[1]}` }));
      }
      for (const m of line.matchAll(new RegExp('`:(\\d+)`\\s*(' + SYMS + ')', 'g'))) {
        const near = nearest(m.index);
        if (!near || near.base !== 'labels.js') continue;
        const syms = [...m[2].matchAll(/`([A-Za-z_$][\w$]*)`/g)].map((x) => x[1]);
        for (const sym of syms) anchors.push({ seq, sym, line: Number(m[1]), where: `:${m[1]}` });
      }
      for (const m of line.matchAll(/`([A-Za-z_$][\w$]*):(\d+)`/g)) {
        if (!symLine.has(m[1])) continue;
        anchors.push({ seq, sym: m[1], line: Number(m[2]), where: `${m[1]}:${m[2]}` });
      }
    }
  }
}

const bad = anchors.filter((a) => symLine.get(a.sym) !== a.line);
console.log(`scanned=${anchors.length} anchors against src/web/dashboard/labels.js (${symLine.size} symbols)`);
if (bad.length) {
  console.log('ANCHORS FAIL');
  for (const b of [...new Set(bad.map((x) => `  ${x.seq}: ${x.where} \`${x.sym}\` — 实际第 ${symLine.get(x.sym) ?? '（未定义）'} 行`))]) console.log(b);
  process.exitCode = 1;
} else {
  console.log(`ANCHORS OK n=${anchors.length}`);
}
