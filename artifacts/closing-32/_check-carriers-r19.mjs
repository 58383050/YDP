// CLOSING-32 整改 r19：三载体逐字段核对（fill.json / 验收矩阵 CSV / rule-table.md）＋
// 现行证据一致性（不得残留旧锚点或「接稿措辞判恢复」的历史断言）。
// 用法：node artifacts/closing-32/_check-carriers-r19.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const fill = JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/B03/fill.json'), 'utf8'));
const csv = fs.readFileSync(path.join(ROOT, 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'), 'utf8');
const table = fs.readFileSync(path.join(ROOT, 'artifacts/B03/rule-table.md'), 'utf8');

const SEQS = ['148', '156', '158'];
const csvRows = new Map();
for (const line of csv.split(/\r?\n/)) {
  if (!line.trim()) continue;
  const cells = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { cells.push(cur); cur = ''; }
    else cur += ch;
  }
  cells.push(cur);
  csvRows.set(cells[0], cells);
}

// 现行证据必须出现；旧锚点与历史「接稿判恢复」措辞必须消失。
const MUST_HAVE = [
  ['loc', 'page-notice.js:20-82'],
  ['loc', 'page-identity.js:61-70'],
  ['loc', 'probe-verdict.js:59-67'],
  ['loc', '`:87-100`'],
  ['ev', '155-pixiv-homepage-notice.test.mjs'],
  ['ev', '155-trusted-404-notice.test.mjs'],
  ['ev', '155-page-failure-notice.test.mjs'],
  ['ev', 'rem-r10.md…rem-r19.md'],
];
const MUST_NOT_HAVE = [
  'page-identity.js:121-132',
  'page-identity.js:97-126',
  'page-identity.js:139-148',
  'probe-verdict.js:94-99',
  'probe-verdict.js:60-66',
  '`:86-104`',
  '接稿范围不误停用',
  '接稿来源与大小写恢复',
  '图标委托恢复',
  '接稿说明恢复',
  'Discord server icon design requests` 恢复',
];

let bad = 0;
for (const seq of SEQS) {
  const row = fill.rows[seq];
  const cells = csvRows.get(row.id);
  if (!cells) { console.log(`FAIL ${seq} ${row.id} 不在 CSV`); bad += 1; continue; }
  for (const [name, idx] of [['loc', 6], ['plan', 7], ['ev', 8], ['status', 9]]) {
    if (cells[idx] !== row[name]) {
      console.log(`FAIL ${seq} ${row.id} ${name} fill≠csv`);
      bad += 1;
    }
  }
  const tableLine = table.split('\n').find((line) => line.includes(`| ${seq} | ${row.id} |`));
  if (!tableLine) { console.log(`FAIL ${seq} ${row.id} 不在 rule-table.md`); bad += 1; continue; }
  const carriers = [['fill', `${row.loc}\n${row.plan}\n${row.ev}`], ['csv', cells.join('\n')], ['table', tableLine]];
  for (const [name, needle] of MUST_HAVE) {
    if (!carriers[0][1].includes(needle)) { console.log(`FAIL ${seq} ${row.id} ${name} 缺 ${needle}`); bad += 1; }
    if (!tableLine.includes(needle)) { console.log(`FAIL ${seq} ${row.id} rule-table 缺 ${name}:${needle}`); bad += 1; }
  }
  for (const stale of MUST_NOT_HAVE) {
    for (const [carrier, text] of carriers) {
      if (text.includes(stale)) {
        console.log(`FAIL ${seq} ${row.id} ${carrier} 残留旧文本: ${stale}`);
        bad += 1;
      }
    }
  }
}
console.log(`CARRIERS=${bad === 0 ? 'PASS' : 'FAIL'} rows=${SEQS.length} bad=${bad}`);
process.exitCode = bad === 0 ? 0 : 1;
