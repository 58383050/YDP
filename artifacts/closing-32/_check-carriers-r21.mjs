// CLOSING-32 整改 r21：三载体逐字段核对（fill.json / 验收矩阵 CSV / rule-table.md）＋
// 本轮锚点一致性（新锚点必须出现，旧锚点必须清零）。
// 用法：node artifacts/closing-32/_check-carriers-r21.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const fill = JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/B03/fill.json'), 'utf8'));
const csv = fs.readFileSync(path.join(ROOT, 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'), 'utf8');
const table = fs.readFileSync(path.join(ROOT, 'artifacts/B03/rule-table.md'), 'utf8');
const update = JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/closing-32/rows-update-r21.json'), 'utf8'));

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

const MUST_HAVE = [
  ['loc', 'html-document.js:272-350`（'],
  ['loc', 'html-document.js:340-350`（'],
  ['loc', 'html-document.js:184-188`（'],
  ['loc', 'page-notice.js:20-86`（'],
  ['loc', 'page-notice.js:83-86`（'],
  ['loc', 'page-notice.js:47-52`（'],
  ['loc', 'unavailable-alice'],
  ['loc', 'noscript'],
  ['loc', 'page-identity.js:61-70'],
  ['loc', 'probe-verdict.js:59-67'],
  ['plan', 'r21 两个缺口'],
  ['plan', 'noscript'],
  ['ev', '155-noscript-visible-text.test.mjs'],
  ['ev', '155-page-failure-notice.test.mjs'],
  ['ev', 'rem-r10.md…rem-r21.md'],
];
const MUST_NOT_HAVE = [
  'html-document.js:264-346',
  'html-document.js:337-346',
  'page-notice.js:20-81',
  'page-notice.js:78-81',
  'rem-r19.md 为历史轮次',
  'rem-r20.md 为历史轮次',
  'page-identity.js:121-132',
  'probe-verdict.js:94-99',
  '接稿说明恢复',
];

let bad = 0;
for (const seq of SEQS) {
  const row = fill.rows[seq];
  const expected = update[seq];
  if (!expected) { console.log(`FAIL ${seq} 不在 rows-update-r21.json`); bad += 1; continue; }
  for (const name of ['loc', 'plan', 'ev', 'status']) {
    if (row[name] !== expected[name]) { console.log(`FAIL ${seq} ${row.id} ${name} fill≠rows-update`); bad += 1; }
  }
  const cells = csvRows.get(row.id);
  if (!cells) { console.log(`FAIL ${seq} ${row.id} 不在 CSV`); bad += 1; continue; }
  for (const [name, idx] of [['loc', 6], ['plan', 7], ['ev', 8], ['status', 9]]) {
    if (cells[idx] !== row[name]) { console.log(`FAIL ${seq} ${row.id} ${name} fill≠csv`); bad += 1; }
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
