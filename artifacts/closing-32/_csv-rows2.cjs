const fs = require('fs');
const lines = fs.readFileSync('artifacts/acceptance/G_闇€姹傚埌鏂板疄鐜癬楠屾敹鐭╅樀.csv', 'utf8').split(/\r?\n/);
const want = new Set(['G-CAND-128', 'G-CAND-196', 'G-CAND-199', 'G-CAND-203', 'G-CAND-494', 'G-CAND-500', 'G-CAND-507']);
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
  console.log('瑙勫垯鏂囦欢: ' + c[4]);
  console.log('瑕嗙洊鏍搁獙: ' + c[5]);
  console.log('瀹炵幇浣嶇疆: ' + c[6]);
  console.log('楠屾敹璁″垝: ' + c[7]);
  console.log('瀹為檯璇佹嵁: ' + c[8]);
  console.log('鐘舵€? ' + c[9]);
  console.log('');
}

