#!/usr/bin/env node
// 模块契约表机检：node tools/check-contract.mjs <contract.json | 契约目录>
// 目录模式：读 index.json，按 domains[].file 合并；每个文件必须 ≤20000 B（最高要求 2 的机检落地）。
// 只核结构，不解析散文。末行 PASS/FAIL。
import { readFileSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const KINDS = new Set(['server', 'web', 'test', 'evidence']);
const REQ = ['id', 'path', 'kind', 'problem', 'exports', 'dependsOn', 'changeReason', 'seqs'];
const LIMIT = 20000;

const file = process.argv[2];
if (!file) {
  console.error('usage: node tools/check-contract.mjs <contract.json | contract-dir>');
  process.exit(2);
}

const loadErrs = [];
const sizeErrs = [];
let json;
let fileCount = 1;
try {
  if (statSync(file).isDirectory()) {
    const idxPath = join(file, 'index.json');
    const idxRaw = readFileSync(idxPath, 'utf8');
    if (Buffer.byteLength(idxRaw) > LIMIT) sizeErrs.push(`index.json ${Buffer.byteLength(idxRaw)} B > ${LIMIT}`);
    json = JSON.parse(idxRaw);
    const domains = Array.isArray(json.domains) ? json.domains : [];
    if (domains.length === 0) loadErrs.push('index.json domains 为空');
    const declared = new Set(['index.json']);
    json.modules = [];
    for (const d of domains) {
      if (!d.file || declared.has(d.file)) {
        loadErrs.push(`domains 条目 file 缺失或重复: ${d.file}`);
        continue;
      }
      declared.add(d.file);
      const raw = readFileSync(join(file, d.file), 'utf8');
      const bytes = Buffer.byteLength(raw);
      if (bytes > LIMIT) sizeErrs.push(`${d.file} ${bytes} B > ${LIMIT}`);
      const j = JSON.parse(raw);
      const mods = Array.isArray(j.modules) ? j.modules : [];
      if (d.domain && j.domain !== d.domain) loadErrs.push(`${d.file} domain 不符: ${j.domain} != ${d.domain}`);
      if (typeof d.modules === 'number' && d.modules !== mods.length) loadErrs.push(`${d.file} 声明 ${d.modules} 个模块，实际 ${mods.length}`);
      for (const m of mods) if (String(m?.id ?? '').split('/')[0] !== d.domain) loadErrs.push(`${d.file} 含跨域模块 ${m?.id}`);
      json.modules.push(...mods);
    }
    for (const f of readdirSync(file)) {
      if (f.endsWith('.json') && !declared.has(f)) loadErrs.push(`目录内未被 index 索引的文件: ${f}`);
    }
    const t = json.totals ?? {};
    if (typeof t.modules === 'number' && t.modules !== json.modules.length) loadErrs.push(`totals.modules ${t.modules} != 实际 ${json.modules.length}`);
    fileCount = declared.size;
  } else {
    const raw = readFileSync(file, 'utf8');
    if (Buffer.byteLength(raw) > LIMIT) sizeErrs.push(`${file} ${Buffer.byteLength(raw)} B > ${LIMIT}`);
    json = JSON.parse(raw);
  }
} catch (e) {
  console.log(`FAIL CONTRACT parse: ${e.message}`);
  process.exit(1);
}

const errs = [...loadErrs, ...sizeErrs];
const modules = Array.isArray(json.modules) ? json.modules : [];
if (modules.length === 0) errs.push('modules 为空');
const entrypoints = new Set(Array.isArray(json.entrypoints) ? json.entrypoints : []);

const ids = new Set();
for (const [i, m] of modules.entries()) {
  const at = `modules[${i}](${m?.id ?? '?'})`;
  for (const k of REQ) if (!(k in m)) errs.push(`${at} 缺字段 ${k}`);
  if (!('signatures' in m)) errs.push(`${at} 缺字段 signatures`);
  if (m.id && !/^[a-z0-9-]+\/[a-z0-9./-]+$/.test(m.id)) errs.push(`${at} id 格式应为 <域>/<名>，实际 ${m.id}`);
  if (m.id && ids.has(m.id)) errs.push(`${at} id 重复 ${m.id}`);
  if (m.id) ids.add(m.id);
  if (!KINDS.has(m.kind)) errs.push(`${at} kind 非法 ${m.kind}`);
  if (typeof m.problem !== 'string' || m.problem.length < 6) errs.push(`${at} problem 缺失或过短`);
  if (typeof m.problem === 'string' && /[；;]/.test(m.problem)) errs.push(`${at} problem 含分号并列（违反单一问题）`);
  if (typeof m.problem === 'string' && m.problem.length > 80) errs.push(`${at} problem 超 80 字，需压缩为一句话`);
  if (typeof m.problem === 'string' && /还.*还/.test(m.problem)) errs.push(`${at} problem 出现「还…还…」`);
  if (!Array.isArray(m.exports)) errs.push(`${at} exports 非数组`);
  else if (m.exports.length === 0 && (m.kind === 'server' || m.kind === 'web')) errs.push(`${at} ${m.kind} 模块 exports 为空`);
  if (typeof m.changeReason !== 'string' || m.changeReason.length < 4) errs.push(`${at} changeReason 缺失`);
  if (!Array.isArray(m.seqs)) errs.push(`${at} seqs 非数组`);
  if (m.signatures !== undefined) {
    if (!m.signatures || typeof m.signatures !== 'object' || Array.isArray(m.signatures)) errs.push(`${at} signatures 非对象`);
    else {
      for (const name of Array.isArray(m.exports) ? m.exports : []) {
        const sig = m.signatures[name];
        if (typeof sig !== 'string' || sig.trim().length < 8) errs.push(`${at} 导出 ${name} 无签名（入参/返回值/载荷）`);
      }
      for (const k of Object.keys(m.signatures)) if (!(Array.isArray(m.exports) ? m.exports : []).includes(k)) errs.push(`${at} signatures 含未导出项 ${k}`);
    }
  }
}

// 义务项登记与断言覆盖：契约阶段的可运行证据落点＝测试模块 asserts 互指
const obligations = Array.isArray(json.obligations) ? json.obligations : [];
if (obligations.length === 0) errs.push('index.json obligations 为空（逐句义务须数据化）');
const obIds = new Set(obligations.map((o) => o && o.id));
const needAsserts = new Set(obligations.filter((o) => o && (o.type === 'in' || o.type === 'partial')).map((o) => o.id));
const covered = new Set();
for (const m of modules) {
  if (m.kind !== 'test') continue;
  if (!Array.isArray(m.asserts) || m.asserts.length === 0) {
    errs.push(`${m.id} test 模块 asserts 为空`);
    continue;
  }
  for (const a of m.asserts) {
    if (!obIds.has(a)) errs.push(`${m.id} asserts 未登记义务项 ${a}`);
    else covered.add(a);
  }
}
const noAssert = [...needAsserts].filter((a) => !covered.has(a)).sort();
if (noAssert.length) errs.push(`义务项无断言登记: ${noAssert.join(',')}`);

// 本批消费、但他批交付的既有接口：登记签名，不参与 seq 归属与单一职责判定
const externals = new Map();
for (const e of Array.isArray(json.externals) ? json.externals : []) {
  const at = `externals(${e?.id ?? '?'})`;
  if (!e || typeof e.id !== 'string' || !/^[a-z0-9-]+\/[a-z0-9./-]+$/.test(e.id)) {
    errs.push(`${at} id 非法`);
    continue;
  }
  externals.set(e.id, e);
  if (!e.exports || typeof e.exports !== 'object' || Array.isArray(e.exports)) {
    errs.push(`${at} exports 缺失`);
    continue;
  }
  for (const [k, v] of Object.entries(e.exports)) {
    if (typeof v !== 'string' || v.trim().length < 8) errs.push(`${at}#${k} 无签名`);
  }
}

// 依赖必须接口级：<moduleId> 或 <moduleId>#<export>；禁止路径深引用
const depRe = /^[a-z0-9-]+\/[a-z0-9./-]+(#[A-Za-z_][A-Za-z0-9_]*)?$/;
let depCount = 0;
let extDepCount = 0;
for (const m of modules) {
  if (!Array.isArray(m.dependsOn)) continue;
  for (const d of m.dependsOn) {
    depCount += 1;
    if (typeof d !== 'string' || !depRe.test(d)) errs.push(`${m.id} 依赖非接口级: ${d}`);
    if (/src\/|\.\.|\.js$/.test(d)) errs.push(`${m.id} 依赖含路径/扩展名: ${d}`);
    const [target, name] = typeof d === 'string' ? d.split('#') : ['', ''];
    if (!target || target === 'external' || ids.has(target)) continue;
    if (!externals.has(target)) {
      errs.push(`${m.id} 依赖未登记模块: ${d}`);
      continue;
    }
    extDepCount += 1;
    if (name && !(name in (externals.get(target).exports ?? {}))) errs.push(`${m.id} 依赖外部接口未登记: ${d}`);
  }
}

// 公开面必须有读者：本批导出须被至少一个模块以 <id>#<export> 引用，或在 entrypoints／publicExports 登记
const exposed = new Set([...entrypoints, ...(Array.isArray(json.publicExports) ? json.publicExports : [])]);
const referenced = new Set();
for (const m of modules) for (const d of Array.isArray(m.dependsOn) ? m.dependsOn : []) {
  if (typeof d === 'string' && d.includes('#')) referenced.add(d);
}
for (const m of modules) for (const e of Array.isArray(m.exports) ? m.exports : []) {
  const key = `${m.id}#${e}`;
  if (!referenced.has(key) && !exposed.has(key)) errs.push(`${m.id} 导出 ${e} 零读者（未在 entrypoints/publicExports 登记，也无 dependsOn 引用）`);
}

// seq 覆盖：默认 M5 三十条；notApplicable 登记「不涉及」
const na = new Set(Array.isArray(json.notApplicable) ? json.notApplicable.map(Number) : []);
const need = new Set(
  [124, 125, ...Array.from({ length: 15 }, (_, i) => 675 + i), ...Array.from({ length: 11 }, (_, i) => 751 + i), 1041, 1068].filter((s) => !na.has(s)),
);
const have = new Set();
for (const m of modules) if (Array.isArray(m.seqs)) for (const s of m.seqs) have.add(Number(s));
const missing = [...need].filter((s) => !have.has(s)).sort((a, b) => a - b);
const extra = [...have].filter((s) => !need.has(s) && !na.has(s)).sort((a, b) => a - b);
const naHit = [...have].filter((s) => na.has(s)).sort((a, b) => a - b);
if (missing.length) errs.push(`seq 未归属: ${missing.join(',')}`);
if (extra.length) errs.push(`seq 超出本批: ${extra.join(',')}`);
if (naHit.length) errs.push(`notApplicable 的 seq 不得同时归属模块: ${naHit.join(',')}`);

if (errs.length) {
  for (const e of errs.slice(0, 40)) console.log('  - ' + e);
  console.log(`FAIL CONTRACT modules=${modules.length} files=${fileCount} errors=${errs.length}`);
  process.exit(1);
}
console.log(`PASS CONTRACT modules=${modules.length} seqCoverage=${need.size}/${need.size} na=${na.size} deps=${depCount} ext=${extDepCount}/${externals.size} asserts=${covered.size}/${needAsserts.size} files=${fileCount}`);
