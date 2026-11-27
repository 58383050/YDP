const fs = require('fs');
const path = require('path');

const ROOT = 'D:/program files/tools/codeg-YDP';
const CSV = path.join(ROOT, 'artifacts/B06/m1/rows-b06-all.csv');
const FILL = path.join(ROOT, 'artifacts/B06/fill.json');

const D = 'src/server/download/';
const W = 'src/web/waterfall/';
const L = 'src/server/library/';
const T = 'tests/unit/download/';
const TI = 'tests/integration/download/';
const SQL = 'src/server/db/migrations/';

const loc = {
  '708': `${D}admission.js:19; ${D}service.js:168; ${D}routes.js:10`,
  '709': `${D}admission.js:19; ${D}service.js:175`,
  '710': `${D}service.js:80; ${D}admission.js:41`,
  '711': `${D}service.js:158; ${D}repository.js:36; ${D}repository.js:42; ${D}repository.js:47`,
  '712': `${D}service.js:211; ${D}service.js:212`,
  '713': `${D}runner.js:22; ${D}runner.js:28`,
  '714': `${D}runner.js:47; ${D}runner.js:56`,
  '715': `${D}runner.js:65; ${D}runner.js:67`,
  '716': `${D}admission.js:22; ${D}writer.js:20`,
  '717': `${D}panel.js:20; ${D}panel.js:24; ${D}read-model.js:8`,
  '718': `${D}panel.js:22; ${D}panel.js:23; ${D}repository.js:168`,
  '719': `${L}removal.js:20; ${D}repository.js:155`,
  '720': `${D}size-admission.js:14; ${D}runner.js:47`,
  '721': `${D}service.js:80; ${D}service.js:97; ${D}service.js:202`,
  '722': `${D}admission.js:41; ${D}service.js:55`,
  '723': `${D}repository.js:82; ${D}service.js:200`,
  '724': `${D}routes.js:17; ${D}panel.js:29`,
  '725': `${D}runner.js:48; ${D}runner.js:54; ${D}routes.js:5`,
  '726': `${D}naming.js:50; ${D}repository.js:84; ${D}writer.js:20; ${SQL}025_version_attribution.sql:3`,
  '727': `${D}routes.js:5; ${L}download-state.js:3; src/server/waterfall/filter.js:21`,
  '728': `${D}repository.js:82; ${D}version-identity.js:12; ${SQL}023_download_task_content_key.sql:2`,
  '729': `${D}runner.js:67; ${D}repository.js:162; ${D}repository.js:141`,
  '730': `${D}writer.js:20; ${D}repository.js:112`,
  '731': `${D}runner.js:48; ${D}runner.js:56`,
  '732': `${D}service.js:212; ${D}routes.js:10; ${D}read-model.js:8`,
  '733': `${D}panel.js:20; ${D}panel.js:22; ${D}repository.js:168`,
  '734': `${D}repository.js:69; ${D}runner.js:47; ${D}runner.js:56`,
  '735': `${D}admission.js:41; ${D}service.js:80`,
  '736': `${L}download-state.js:3; src/server/waterfall/repository.js:111; ${W}download-badge.js:8`,
  '737': `${D}routes.js:5; ${D}runner.js:67; ${D}runner.js:47`,
  '738': `${L}presence.js:27; ${D}routes.js:23; ${L}download-state.js:5; ${D}redownload.js:6`,
  '739': `${D}panel.js:22; ${D}runner.js:67; ${D}repository.js:168`,
  '1030': `${D}naming.js:15; src/server/library/naming.js:31; src/server/library/naming.js:139`,
  '1031': `${D}runner.js:47; ${D}runner.js:56; ${D}repository.js:141`,
  '1066': `${D}source-selection.js:35; ${D}source-selection.js:63; ${D}transfer.js:21; ${D}writer.js:29; ${D}size-admission.js:32; ${D}repository.js:117; ${SQL}026_download_task_expected_size.sql:3`,
  '1070': `${D}runner.js:67; ${D}runner.js:47; ${D}repository.js:162`,
};

function parseCsv(text) {
  const lines = text.trimEnd().split(/\r?\n/);
  const header = lines.shift();
  const rows = lines.map((line) => {
    const cells = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i += 1; }
        else quoted = !quoted;
      } else if (ch === ',' && !quoted) { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    return cells;
  });
  return { header, rows };
}

function quote(value) {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

const csv = parseCsv(fs.readFileSync(CSV, 'utf8'));
for (const row of csv.rows) {
  if (!Object.hasOwn(loc, row[0])) throw new Error(`unknown seq ${row[0]}`);
  row[2] = loc[row[0]];
}
fs.writeFileSync(CSV, `${csv.header}\n${csv.rows.map((r) => r.map(quote).join(',')).join('\n')}\n`);

const fill = JSON.parse(fs.readFileSync(FILL, 'utf8'));
for (const [seq, value] of Object.entries(loc)) {
  if (!fill.rows[seq]) throw new Error(`missing fill row ${seq}`);
  fill.rows[seq].loc = value;
}
fs.writeFileSync(FILL, `${JSON.stringify(fill, null, 2)}\n`);

let count = 0;
let bad = 0;
for (const [seq, value] of Object.entries(loc)) {
  for (const anchor of value.split('; ')) {
    const [file, lineText] = anchor.split(':');
    const lines = fs.readFileSync(path.join(ROOT, file), 'utf8').split(/\r?\n/);
    const line = lines[Number(lineText) - 1] ?? '';
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//') || /^[{}();,]+$/.test(trimmed)) bad += 1;
    count += 1;
    console.log(`${seq}\t${anchor}\t${trimmed}`);
  }
}
console.log(`ANCHORS=${count} LOC_BAD=${bad}`);
if (bad) process.exitCode = 1;
