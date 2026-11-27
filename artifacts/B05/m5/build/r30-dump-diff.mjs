import { readFileSync } from 'node:fs';
const fixed = readFileSync('artifacts/B05/m5/build/similarity-session.fixed.js', 'utf8').replaceAll('\r\n', '\n');
const cur = readFileSync('src/web/waterfall/similarity-session.js', 'utf8').replaceAll('\r\n', '\n');
const linesF = fixed.split('\n');
const linesC = cur.split('\n');
console.log('fixed lines', linesF.length, 'cur lines', linesC.length);
let i = 0, j = 0;
while (i < linesF.length || j < linesC.length) {
  if (linesF[i] === linesC[j]) { i++; j++; continue; }
  const nextMatch = (a, b) => { for (let k = 0; k < 12; k++) for (let l = 0; l < 12; l++) if (linesF[a+k] === linesC[b+l] && linesF[a+k] !== undefined) return [k,l]; return [0,0]; };
  const [da, db] = nextMatch(i, j);
  console.log('--- fixed', i+1, '-> cur', j+1, '---');
  console.log('F', linesF.slice(i, i+Math.max(da,1)).map((x,n)=>(i+n+1)+': '+x).join('\nF '));
  console.log('C', linesC.slice(j, j+Math.max(db,1)).map((x,n)=>(j+n+1)+': '+x).join('\nC '));
  i += Math.max(da,1); j += Math.max(db,1);
  if (i > linesF.length && j > linesC.length) break;
}
