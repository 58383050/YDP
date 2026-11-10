// r7 临时扫描：列出符号在 src/ 的全部出现（区分定义行/调用行），用后即删。
import fs from 'node:fs';
import path from 'node:path';

const syms = process.argv.slice(2);
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(js|vue|mjs)$/.test(e.name)) files.push(p);
  }
})('src');

const defRe = (s) => new RegExp(`(function\\s+${s}\\b|const\\s+${s}\\b|let\\s+${s}\\b|^\\s*${s}\\s*\\(|^\\s*async\\s+${s}\\b|\\b${s}\\s*\\([^)]*\\)\\s*\\{\\s*$)`);

for (const s of syms) {
  const out = [];
  for (const fp of files) {
    const lines = fs.readFileSync(fp, 'utf8').split('\n');
    lines.forEach((ln, i) => {
      if (!new RegExp(`\\b${s}\\b`).test(ln)) return;
      const isDef = defRe(s).test(ln);
      out.push(`${isDef ? 'DEF ' : 'USE '}${fp.replace(/\\/g, '/')}:${i + 1} ${ln.trim().slice(0, 110)}`);
    });
  }
  console.log(`\n### ${s} (${out.length})`);
  for (const o of out.slice(0, 14)) console.log('  ' + o);
  if (out.length > 14) console.log(`  ...+${out.length - 14} more`);
}
