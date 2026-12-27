const fs = require('fs');
const lines = fs.readFileSync('artifacts/acceptance/G_需求到新实现_验收矩阵.csv', 'utf8').split(/\r?\n/);
const want = new Set(['G-CAND-03', 'G-CAND-151', 'G-CAND-180', 'G-CAND-181', 'G-CAND-489', 'G-CAND-499', 'G-CAND-520', 'G-CAND-199']);
function parse(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}
for (const line of lines.slice(1)) {
  if (!line.trim()) continue;
  const c = parse(line);
  if (!want.has(c[0])) continue;
  console.log('===== ' + c[0] + ' | ' + c[1] + ' | ' + c[3]);
  console.log('规则文件: ' + c[4]);
  console.log('覆盖核验: ' + c[5]);
  console.log('实现位置: ' + c[6]);
  console.log('验收计划: ' + c[7]);
  console.log('实际证据: ' + c[8]);
  console.log('状态: ' + c[9]);
  console.log('');
}
