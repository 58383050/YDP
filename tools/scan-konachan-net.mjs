#!/usr/bin/env node
// G-CAND-09（seq 9）判据 (1)：K 适配器目标域只有 konachan.com——
// konachan.net 作为抓取目标或站点入口在 src/ 内出现次数须为 0（tests/ 的负向断言文本不在此列）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else if (e.name.endsWith('.js') || e.name.endsWith('.vue') || e.name.endsWith('.json')) out.push(full);
  }
  return out;
}

let hits = 0;
for (const f of walk(SRC)) {
  const text = fs.readFileSync(f, 'utf8');
  const n = (text.match(/konachan\.net/gi) ?? []).length;
  if (n > 0) {
    hits += n;
    console.error(`FAIL ${path.relative(ROOT, f)}: konachan.net 出现 ${n} 次`);
  }
}
if (hits > 0) {
  console.error(`FAIL konachan-net hits=${hits}（判据：0）`);
  process.exit(1);
}
console.log('PASS konachan-net hits=0（K 目标域仅 konachan.com）');
