import fs from 'node:fs';
import crypto from 'node:crypto';

const BEFORE = 'artifacts/B05/m5/r8-before.md';
const PLAN = 'artifacts/B05/m5-plan.md';
const MANIFEST = 'artifacts/B05/m5/r8-applied.json';

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const beforeText = fs.readFileSync(BEFORE, 'utf8');
const beforeSha = crypto.createHash('sha256').update(beforeText, 'utf8').digest('hex');
if (beforeSha !== manifest.before.sha256) throw new Error('before snapshot sha mismatch');

const originalLines = beforeText.split('\r\n');
if (originalLines.length !== 948) throw new Error(`unexpected line parts ${originalLines.length}`);
const lines = originalLines.slice();

const GLOBAL = { old: ':419', new: ':566', expected: 38 };
const globalBefore = lines.map((line) => line.split(GLOBAL.old).length - 1);
let globalHits = 0;
for (let i = 0; i < lines.length; i += 1) {
  const parts = lines[i].split(GLOBAL.old);
  if (parts.length > 1) {
    globalHits += parts.length - 1;
    lines[i] = parts.join(GLOBAL.new);
  }
}
if (globalHits !== GLOBAL.expected) throw new Error(`global hits ${globalHits}`);

for (const edit of manifest.applied) {
  const idx = edit.line - 1;
  const count = lines[idx].split(edit.old).length - 1;
  if (count !== 1) throw new Error(`${edit.id} line ${edit.line}: occurrence ${count}`);
  lines[idx] = lines[idx].replace(edit.old, edit.new);
}

const draft = lines.join('\r\n');
const body = draft.slice(0, draft.lastIndexOf('\r\nM5_PLAN: '));
const bodyBytes = Buffer.byteLength(body, 'utf8');
const bodyLines = body.split('\r\n').length - 1;
const bodySha = crypto.createHash('sha256').update(body, 'utf8').digest('hex');
lines[lines.length - 2] = `M5_PLAN: PASS-READY bytes=${bodyBytes} lines=${bodyLines} sha256=${bodySha}`;
const newText = lines.join('\r\n');
fs.writeFileSync(PLAN, newText, 'utf8');

const back = lines.slice(0, -1);
back[back.length - 1] = originalLines[originalLines.length - 2];
for (let k = manifest.applied.length - 1; k >= 0; k -= 1) {
  const edit = manifest.applied[k];
  const idx = edit.line - 1;
  const count = back[idx].split(edit.new).length - 1;
  if (count !== 1) throw new Error(`reverse ${edit.id}: occurrence ${count}`);
  back[idx] = back[idx].replace(edit.new, edit.old);
}
for (let i = 0; i < back.length; i += 1) {
  let remaining = globalBefore[i];
  let pos = 0;
  while (remaining > 0) {
    const hit = back[i].indexOf(GLOBAL.new, pos);
    if (hit < 0) throw new Error(`reverse global line ${i + 1}`);
    back[i] = back[i].slice(0, hit) + GLOBAL.old + back[i].slice(hit + GLOBAL.new.length);
    pos = hit + GLOBAL.old.length;
    remaining -= 1;
  }
}
const reconstructed = back.concat(originalLines[originalLines.length - 1]).join('\r\n');
if (reconstructed !== beforeText) throw new Error('reverse substitution mismatch');

const afterSha = crypto.createHash('sha256').update(newText, 'utf8').digest('hex');
console.log(JSON.stringify({
  before: { bytes: Buffer.byteLength(beforeText), sha256: beforeSha },
  after: { bytes: Buffer.byteLength(newText), sha256: afterSha, bodyBytes, bodyLines, bodySha },
  edits: manifest.applied.length,
  globalHits,
  reverse: 'PASS',
}));
