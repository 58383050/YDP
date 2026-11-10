#!/usr/bin/env node
// B02 §8 M6 负向断言（卷三 §7 B02→B05 整簇移交终局裁定）：
// 高清详情簇（seq 95—104、1085—1088）整簇移交 B05-03，本批零实现——
// platform 无 `detail-*` 文件、无 detail 端点/组合根注入残留，`detail-` 命中须为 0。
// （port-pool 的 Ajax category 'detail' 为 seq 93 的普通目录/详情取数分账，无连字符，不在判据内。）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLATFORM = path.join(ROOT, 'src', 'server', 'platform');
const MAIN = path.join(ROOT, 'src', 'server', 'main.js');

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

let hits = 0;
const fail = (msg) => {
  hits += 1;
  console.error(`FAIL ${msg}`);
};

// (1) platform 内不得存在 detail-* 文件/目录（机制本体与空壳都不建）
for (const f of walk(PLATFORM)) {
  if (/(^|[/\\])detail/i.test(path.relative(PLATFORM, f))) {
    fail(`detail 文件残留：${path.relative(ROOT, f)}`);
  }
  // (2) platform 源码内容 `detail-` 命中 0（含 detail-queue/detail-cache 等端点与模块名）
  const text = fs.readFileSync(f, 'utf8');
  const n = (text.match(/detail-/g) ?? []).length;
  if (n > 0) fail(`${path.relative(ROOT, f)}: detail- 出现 ${n} 次`);
}

// (3) 组合根注入残留：main.js 不得 import/装配任何 detail 模块
const mainText = fs.readFileSync(MAIN, 'utf8');
for (const [i, line] of mainText.split('\n').entries()) {
  if (/import\s|require\s*\(/.test(line) && /detail/i.test(line)) {
    fail(`main.js:${i + 1} detail 注入残留`);
  }
}

if (hits > 0) {
  console.error(`FAIL no-detail-shell hits=${hits}（判据：0；整簇移交 B05-03，B02 零实现）`);
  process.exit(1);
}
console.log('PASS no-detail-shell hits=0（platform 无 detail-* 文件、无 detail 端点/注入残留）');
