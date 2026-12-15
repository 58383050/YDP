#!/usr/bin/env node
// G-CAND-09（seq 9）判据 (1)：K 适配器目标域只有 konachan.com——
// 2026-12-15 仅公开画师建表可使用备用域。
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
  let text = fs.readFileSync(f, 'utf8');
  if (f === path.join(SRC, 'server/platform/adapters/konachan.js')) {
    text = text.replace("export const KONACHAN_PROFILE_ORIGIN = 'https://konachan.net';", '');
  }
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
console.log('PASS konachan-net hits=0（公开画师索引以外）');
