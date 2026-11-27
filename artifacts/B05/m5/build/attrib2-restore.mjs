// 归因用：把产品文件按指定 hunk 还原成 fixed 侧，仅供单次探针，跑完立刻写回原字节。
// 用法：node attrib2-restore.mjs <hunkIndex> [--revert]
import fs from 'node:fs';

const PROD = 'src/web/waterfall/similarity-session.js';
const FIXED = 'artifacts/B05/m5/build/similarity-session.fixed.js';
const BACKUP = 'D:/tmp/attrib2-orig.js';

const arg = process.argv[2];

if (arg === '--restore-backup') {
  fs.writeFileSync(PROD, fs.readFileSync(BACKUP));
  console.log('restored from backup');
  process.exit(0);
}

const index = Number(arg);
const hunks = fs
  .readFileSync('D:/tmp/hunks19.tsv', 'utf8')
  .replace(/^\uFEFF/, '')
  .trim()
  .split(/\r?\n/)
  .map((line) => line.split('\t').map(Number));

const [, a, b, c, d] = hunks.find((row) => row[0] === index);
if (!a) throw new Error(`hunk ${index} not found`);

const prod = fs.readFileSync(PROD, 'utf8').split('\n');
const fixed = fs.readFileSync(FIXED, 'utf8').split('\n');

const target = prod.slice();
target.splice(d === 0 ? c : c - 1, d, ...fixed.slice(a - 1, a - 1 + b));

fs.writeFileSync(PROD, target.join('\n'));
console.log(`hunk ${index}: -${a},${b} +${c},${d} -> prod ${prod.length} => ${target.length} lines`);
