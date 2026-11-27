#!/usr/bin/env node
// 归属快照生成器：从代码与用例反推 seq→模块、依赖方向、状态持有者。
// 用法：node tools/export-contract.mjs [--out <json>] [--seqs 675-689,751-761,1041,1068]
// 只采集事实，不作判定（判定归审核席）。源：src/ tests/ 的 import 边、用例文件 seq 前缀、代码内 @state-holder。
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve, extname } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2);
const argOf = (n, d) => {
  const i = argv.indexOf(n);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};
const OUT = resolve(ROOT, argOf('--out', 'artifacts/B05/m5/build/contract-snapshot.json'));
const CODE_EXT = new Set(['.js', '.mjs', '.cjs', '.vue']);
const TEST_EXT = new Set(['.js', '.mjs']);

const walk = (dir, acc = []) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
};
const read = (p) => readFileSync(p, 'utf8');
const lineOf = (text, idx) => text.slice(0, idx).split('\n').length;

const EXPORT_PATTERNS = [
  /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g,
  /export\s+class\s+([A-Za-z_$][\w$]*)/g,
  /export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g,
];
const IMPORT_RE = /import\s+(?:([\s\S]*?)\s+from\s+)?['"]([^'"]+)['"]/g;
const STATE_RE = /@state-holder\b(.*)$/gm;

const files = walk(join(ROOT, 'src'));
const modules = [];
const byPath = new Map();

for (const abs of files) {
  if (!CODE_EXT.has(extname(abs))) continue;
  const rel = relative(ROOT, abs).split('\\').join('/');
  const text = read(abs);
  const exports = new Set();
  for (const re of EXPORT_PATTERNS) for (const m of text.matchAll(re)) exports.add(m[1]);
  if (/export\s+default\b/.test(text)) exports.add('default');
  for (const m of text.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop().trim();
      if (name) exports.add(name);
    }
  }
  const imports = [];
  for (const m of text.matchAll(IMPORT_RE)) {
    const spec = m[2];
    if (!spec || !spec.startsWith('.')) continue;
    let target = resolve(dirname(abs), spec);
    try {
      if (statSync(target).isDirectory()) target = join(target, 'index.js');
    } catch {
      for (const suf of ['.js', '.mjs', '.vue']) {
        try { statSync(target + suf); target += suf; break; } catch { /* keep */ }
      }
    }
    imports.push({ spec, to: relative(ROOT, target).split('\\').join('/'), line: lineOf(text, m.index) });
  }
  const stateHolders = [...text.matchAll(STATE_RE)].map((m) => ({ line: lineOf(text, m.index), text: m[1].trim() }));
  const mod = { path: rel, exports: [...exports], imports, stateHolders, bytes: Buffer.byteLength(text) };
  modules.push(mod);
  byPath.set(rel, mod);
}

const testFiles = walk(join(ROOT, 'tests')).filter((p) => TEST_EXT.has(extname(p)));
const seqTests = new Map();
const unattributed = [];
for (const abs of testFiles) {
  const rel = relative(ROOT, abs).split('\\').join('/');
  const m = rel.split('/').pop().match(/^(\d+)-/);
  if (!m) { unattributed.push(rel); continue; }
  const seq = Number(m[1]);
  if (!seqTests.has(seq)) seqTests.set(seq, []);
  seqTests.get(seq).push(rel);
}

const seqSpec = argOf('--seqs', '675-689,751-761,1041,1068,124-125');
const need = new Set();
for (const part of seqSpec.split(',')) {
  const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
  if (!m) continue;
  const a = Number(m[1]);
  const b = m[2] == null ? a : Number(m[2]);
  for (let n = a; n <= b; n += 1) need.add(n);
}
const have = [...seqTests.keys()].sort((a, b) => a - b);
const missing = [...need].filter((s) => !seqTests.has(s)).sort((a, b) => a - b);
const extra = have.filter((s) => !need.has(s));

const snapshot = {
  generatedBy: 'tools/export-contract.mjs',
  seqNeed: [...need].sort((a, b) => a - b),
  seqHave: have,
  seqMissing: missing,
  seqExtra: extra,
  seqTests: Object.fromEntries([...seqTests.entries()].sort((a, b) => a[0] - b[0])),
  unattributedTests: unattributed,
  modules,
  stateHolders: modules.flatMap((m) => m.stateHolders.map((s) => ({ path: m.path, ...s }))),
};
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, `${JSON.stringify(snapshot, null, 1)}\n`, 'utf8');

console.log(`SNAPSHOT modules=${modules.length} seq=${have.length}/${need.size} missing=${missing.length} state=${snapshot.stateHolders.length} out=${relative(ROOT, OUT).split('\\').join('/')}`);
if (missing.length) console.log(`  missing seq: ${missing.join(',')}`);
