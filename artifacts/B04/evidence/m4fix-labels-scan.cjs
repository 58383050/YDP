// 主控/执行自核脚本：labels.js 全部导出在 src/**+tests/**（含 .vue，排除本体）的引用计数。
'use strict';
const fs = require('fs');
const path = require('path');
const root = 'D:/program files/tools/codeg-YDP';
const self = path.join(root, 'src/web/dashboard/labels.js');
const src = fs.readFileSync(self, 'utf8');
const names = [...src.matchAll(/^export (?:const|function) ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
function walk(d, out) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|mjs|cjs|vue)$/.test(e.name) && path.resolve(p) !== path.resolve(self)) out.push(p);
  }
}
const files = [];
walk(path.join(root, 'src'), files);
walk(path.join(root, 'tests'), files);
const zero = [];
const counts = {};
for (const n of names) {
  const re = new RegExp('\\b' + n + '\\b', 'g');
  let c = 0;
  for (const f of files) {
    const hits = fs.readFileSync(f, 'utf8').match(re);
    if (hits) c += hits.length;
  }
  counts[n] = c;
  if (c === 0) zero.push(n);
}
console.log('files=' + files.length, 'exports=' + names.length, 'zeroReader=' + zero.length);
if (zero.length) console.log('ZERO:', zero.join(','));
const one = Object.entries(counts).filter(([, c]) => c === 1).map(([k]) => k);
if (one.length) console.log('SINGLE(1 reader):', one.join(','));
