// CLOSING-32 整改 r23：三载体逐字段核对（fill.json / 验收矩阵 CSV / rule-table.md）＋
// 本轮锚点一致性（新措辞必须出现，旧措辞必须清零）。
// 用法：node artifacts/closing-32/_check-carriers-r23.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const fill = JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/B03/fill.json'), 'utf8'));
const csv = fs.readFileSync(path.join(ROOT, 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'), 'utf8');
const table = fs.readFileSync(path.join(ROOT, 'artifacts/B03/rule-table.md'), 'utf8');
const update = JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/closing-32/rows-update-r23.json'), 'utf8'));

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
  ['loc', 'page-notice.js:21-118`（'],
  ['loc', 'page-notice.js:49-75`（'],
  ['loc', '连字符不参与词尾判定'],
  ['loc', '`Unavailable-<a>Retry</a>`'],
  ['loc', '`This page is unavailable-please try again later.`'],
  ['loc', '按出现位置排除'],
  ['loc', 'page-notice.js:108-118`（'],
  ['loc', 'noscript'],
  ['loc', 'page-identity.js:61-70'],
  ['plan', 'r21 两个缺口'],
  ['plan', 'r22 一个回归'],
  ['plan', 'r23 熔断重设计'],
  ['ev', '155-page-notice-tight-hyphen.test.mjs'],
  ['ev', '155-trusted-404-notice.test.mjs'],
  ['ev', '155-pixiv-homepage-notice.test.mjs'],
  ['ev', '155-saved-homepage-maintenance.test.mjs'],
  ['ev', 'rem-r10.md…rem-r23.md'],
];
const MUST_NOT_HAVE = [
  '连字符只在紧接标识符字符时才算标识延续',
  '连字符由负向前瞻排除',
  'rem-r10.md…rem-r22.md',
  'page-notice.js:20-86',
  'page-notice.js:47-52',
  'page-notice.js:83-86',
  'html-document.js:264-346',
  'html-document.js:337-346',
  'rem-r19.md 为历史轮次',
  'rem-r20.md 为历史轮次',
  'page-identity.js:121-132',
  'probe-verdict.js:94-99',
];

let bad = 0;
for (const seq of SEQS) {
  const row = fill.rows[seq];
  const expected = update[seq];
  if (!expected) { console.log(`FAIL ${seq} 不在 rows-update-r23.json`); bad += 1; continue; }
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
