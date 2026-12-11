const fs = require('fs');
const all = JSON.parse(fs.readFileSync('artifacts/closing-32/b03-68.json', 'utf8'));
const upd = JSON.parse(fs.readFileSync('artifacts/closing-32/rows-update.json', 'utf8'));
console.log('update keys', Object.keys(upd).length);
for (const r of all) {
  const u = upd[r.seq];
  if (!u) console.log('NO UPDATE seq=' + r.seq + ' ' + r.rule);
  else if (u.status !== '已实现') console.log('NOT DONE seq=' + r.seq + ' ' + r.rule + ' -> ' + u.status);
}
const extra = Object.keys(upd).filter((k) => !all.some((r) => r.seq === k));
console.log('extra keys:', extra.join(','));
