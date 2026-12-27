// 派单范围块（BATCH=／SEQ=／MUTATE=）的唯一判据来源：ledger/BATCH_PLAN.csv 的 seq→batch，
// 加上 tests/ 用例自带的 seq 声明（文件名前缀优先，其次文件头 `seq 620/636/...` 注释）。
// 不新建手工归属表：路径→批次的每一步都能追到这两处（R8）。
// BATCH 支持显式多批次列表（`BATCH=B03,B05`）：逐项必须是 BATCH_PLAN.csv 真实批次，不得通配/区间；
// 每个声明批次都必须有本批真实 SEQ 锚点，路径真实归属须全部落在声明批次内。
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PLAN = resolve(ROOT, 'ledger/BATCH_PLAN.csv');
// 只有用例文件（`*.test.*` / `*.spec.*`）承载 seq；夹具与 _helper 不算（否则夹具的 seq 会污染它 import 的每个模块）。
const TEST_EXT = /\.(test|spec)\.(js|mjs)$/;
const HEAD_LINES = 24;

export function loadPlan() {
  const rows = readFileSync(PLAN, 'utf8').split(/\r?\n/).filter(Boolean).slice(1);
  const seqBatch = new Map();
  const batches = new Set();
  for (const row of rows) {
    const cells = row.split(',');
    const seq = Number(cells[0]);
    const batch = (cells[3] ?? '').trim();
    if (!Number.isInteger(seq) || !/^B\d{2}$/.test(batch)) continue;
    seqBatch.set(seq, batch);
    batches.add(batch);
  }
  return { seqBatch, batches };
}

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (TEST_EXT.test(e.name)) acc.push(p);
  }
  return acc;
}

// 用例自带的 seq 声明：文件名前缀是第一来源；无前缀时读文件头注释里的 `seq 620/636/637`。
function seqsOfTest(abs, name) {
  const fromName = name.match(/^(\d+)-/);
  if (fromName) return [Number(fromName[1])];
  const head = readFileSync(abs, 'utf8').split(/\r?\n/).slice(0, HEAD_LINES).join('\n');
  const m = head.match(/\bseq\s+([\d/,\s—–-]+)/);
  if (!m) return [];
  return m[1].split(/[^\d]+/).filter(Boolean).map(Number).filter((n) => n > 0);
}

// 用例 import 的 src 路径（解析成仓库相对路径，去扩展名后比较，.js/.vue 都覆盖）。
function srcImportsOf(abs) {
  const text = readFileSync(abs, 'utf8');
  const out = [];
  for (const m of text.matchAll(/from\s+'([^']+)'|require\('([^']+)'\)/g)) {
    const spec = m[1] ?? m[2];
    if (!spec || !spec.startsWith('.')) continue;
    const target = resolve(dirname(abs), spec);
    out.push(relative(ROOT, target).split('\\').join('/'));
  }
  return out;
}

// 返回 Map<路径, Set<seq>>，路径为仓库相对、正斜杠、无扩展名的规范形。
export function loadPathSeqs() {
  const map = new Map();
  for (const abs of walk(resolve(ROOT, 'tests'))) {
    const seqs = seqsOfTest(abs, abs.split(/[\\/]/).pop());
    if (seqs.length === 0) continue;
    for (const raw of srcImportsOf(abs)) {
      const key = raw.replace(/\.(js|mjs|cjs|vue)$/, '');
      if (!key.startsWith('src/')) continue;
      if (!map.has(key)) map.set(key, new Set());
      for (const s of seqs) map.get(key).add(s);
    }
  }
  return map;
}

export function normPath(p) {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\.(js|mjs|cjs|vue)$/, '');
}

// BATCH= 列表解析：只接受显式逗号分隔的 B<NN>，不接受通配、区间或重复项。
export function parseBatchList(raw) {
  const parts = String(raw ?? '').split(',').map((s) => s.trim());
  const batches = [];
  const problems = [];
  for (const p of parts) {
    if (!p) {
      problems.push('BATCH 列表含空项');
      continue;
    }
    if (!/^B\d{2}$/.test(p)) {
      problems.push(`BATCH 项「${p}」不是合法批次（须为 B<NN>）`);
      continue;
    }
    if (batches.includes(p)) {
      problems.push(`BATCH 重复列出 ${p}`);
      continue;
    }
    batches.push(p);
  }
  return { batches, problems };
}

function declaredBatches(batchOrBatches) {
  if (Array.isArray(batchOrBatches)) return batchOrBatches.map((b) => String(b).trim()).filter(Boolean);
  return String(batchOrBatches ?? '').split(',').map((s) => s.trim()).filter(Boolean);
}

// MUTATE 的规范形：消解 `.`／`..`、折大小写、去扩展名。
// 判定必须按「实际落到的路径」，不能按字面前缀——否则 `tools/../src/x`、`SRC/x`、`**` 都能绕过 src/ 判定。
// 返回 { segs, escaped } 或 { error }；`..` 出现在通配段之后无法静态消解，按不可判定拒收。
export function canonical(pattern) {
  const segs = [];
  let escaped = 0;
  for (const seg of pattern.replace(/\\/g, '/').split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (segs.some((s) => s.includes('*'))) return { error: '通配段之后出现 ..，无法静态消解' };
      if (segs.length === 0) { escaped += 1; continue; }
      segs.pop();
      continue;
    }
    segs.push(seg);
  }
  if (segs.length > 0) {
    const last = segs.length - 1;
    segs[last] = segs[last].replace(/\.(js|mjs|cjs|vue)$/, '');
  }
  // 保留原大小写（`artifacts/B05/` 的目录名要能回读），比较时统一折叠。
  return { segs, escaped };
}

// 单段 glob：`**` 跨层，`*` 段内。转义其余正则元字符。
function segGlob(seg) {
  if (seg === '**') return '.*';
  return seg
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '.*')
    .replace(/\*/g, '[^/]*');
}

// 一条 MUTATE 路径（可含 ** 通配）→ 覆盖的仓库相对文件集合（无扩展名规范形）。
// 无通配时原样返回，交由 judgeMutate 判「有没有用例引用」；通配展开为空即视为无证据。
export function expandMutate(pattern, pathSeqs) {
  const c = canonical(pattern);
  if (c.error || c.escaped > 0) return [];
  const norm = c.segs.join('/');
  if (!norm.includes('*')) {
    const want = norm.toLowerCase();
    const hit = [...pathSeqs.keys()].find((k) => k.toLowerCase() === want);
    return [hit ?? norm];
  }
  const re = new RegExp('^' + c.segs.map(segGlob).join('/') + '$', 'i');
  return [...pathSeqs.keys()].filter((k) => re.test(k)).sort();
}

// 路径归属只认两种证据来源，不新建路径→批次表：
//   ① `src/**`：靠用例引用（loadPathSeqs）反推 seq，再经 BATCH_PLAN.csv 得批次；
//   ② `artifacts/B<NN>/**`：批次由目录名本身编码，目录名必须是 BATCH_PLAN.csv 里的合法批次。
// 其余仓库内路径不属于任何批次，归「批外公共面」——该分类不含批次信息，因此对任何 BATCH 同判。
// 只读分区（需求包、冻结原件）不因「公共面」放行：它们连改都不该改。
const READ_ONLY = [/^_intake(\/|$)/i, /^sources\/frozen(\/|$)/i];

// 判定一条 MUTATE：返回 { pattern, files, batches, ok, reason }。
export function judgeMutate(pattern, batch, { seqBatch, pathSeqs }) {
  const raw = pattern.replace(/\\/g, '/');
  const declared = declaredBatches(batch);
  const singleBatch = declared.length === 1 ? declared[0] : null;
  const scopeLabel = singleBatch ?? declared.join(',');
  if (/^[a-zA-Z]:\//.test(raw) || raw.startsWith('/')) {
    return { pattern, files: [], batches: [], ok: false, reason: `仓库外路径不属于任何批次面：${normPath(pattern)}` };
  }
  const c = canonical(pattern);
  if (c.error) return { pattern, files: [], batches: [], ok: false, reason: `${c.error}：${raw}` };
  if (c.escaped > 0) {
    return { pattern, files: [], batches: [], ok: false, reason: `仓库外路径不属于任何批次面：${raw}` };
  }
  const norm = c.segs.join('/');
  const top = c.segs[0] ?? '';

  // 裸通配（`**`／`*` 打头）覆盖整仓，必然含带批次归属的 src/，一律拒。
  if (top.includes('*')) {
    return { pattern, files: [], batches: [], ok: false, reason: `通配覆盖整个仓库（含带批次归属的 src/），须逐面列出：${raw}` };
  }

  for (const re of READ_ONLY) {
    if (re.test(norm)) {
      return { pattern, files: [], batches: [], ok: false, reason: `只读分区不可改：${norm}` };
    }
  }

  // artifacts/：只有第二段是字面目录名才算批外公共面；写成 artifacts/** 会同时覆盖各 B<NN>，判跨批。
  if (/^artifacts(\/|$)/i.test(norm)) {
    const seg = norm.split('/')[1] ?? '';
    const dirBatch = seg.match(/^(B\d{2})$/i);
    if (!dirBatch && (seg === '' || seg === '**' || seg.includes('*'))) {
      const example = singleBatch ?? declared[0] ?? 'B03';
      return { pattern, files: [], batches: [], ok: false, reason: `artifacts/ 下跨批次目录，须逐目录列出（如 artifacts/${example}/**）：${norm}` };
    }
    if (!dirBatch) {
      return { pattern, files: [], batches: [], ok: true, reason: `批外公共面（artifacts/${seg}/，不含批次归属）` };
    }
  }

  const dirBatch = norm.match(/^artifacts\/(B\d{2})(\/|$)/i);
  if (dirBatch) {
    const b = dirBatch[1].toUpperCase();
    if (![...seqBatch.values()].includes(b)) {
      return { pattern, files: [], batches: [b], ok: false, reason: `artifacts/${b}/ 不是 ledger/BATCH_PLAN.csv 里的批次` };
    }
    if (!declared.includes(b)) {
      const tail = singleBatch ? `不是 ${singleBatch}` : `不在声明批次 ${scopeLabel}`;
      return { pattern, files: [], batches: [b], ok: false, reason: `该路径归属批次 ${b}（由目录名 artifacts/${b}/ 判定），${tail}` };
    }
    return { pattern, files: [], batches: [b], ok: true, reason: `归属批次 ${b}（由目录名判定）` };
  }

  // 非 src 的仓库内路径：批外公共面（tools／tests／ledger／仓库根文档等），对任何 BATCH 同判。
  if (!/^src(\/|$)/i.test(norm)) {
    return { pattern, files: [], batches: [], ok: true, reason: `批外公共面（${norm}，不含批次归属）` };
  }

  const files = expandMutate(pattern, pathSeqs);
  const batches = new Set();
  const unknown = [];
  for (const f of files) {
    const seqs = pathSeqs.get(f);
    if (!seqs || seqs.size === 0) {
      unknown.push(f);
      continue;
    }
    for (const s of seqs) {
      const b = seqBatch.get(s);
      if (b) batches.add(b);
      else unknown.push(`${f}#seq${s}`);
    }
  }
  const list = [...batches].sort();
  if (files.length === 0) {
    return { pattern, files, batches: list, ok: false, reason: `通配未覆盖任何有用例引用的路径：${normPath(pattern)}` };
  }
  if (unknown.length) {
    return { pattern, files, batches: list, ok: false, reason: `无法推导归属：${unknown.slice(0, 4).join(' / ')}` };
  }
  if (singleBatch) {
    if (!batches.has(singleBatch)) {
      return { pattern, files, batches: list, ok: false, reason: `该路径归属批次 ${list.join('/') || '（空）'}，不是 ${singleBatch}` };
    }
    const extra = list.filter((b) => b !== singleBatch);
    if (extra.length) {
      return { pattern, files, batches: list, ok: false, reason: `该路径跨批：${list.join('/')}（含 ${extra.join('/')}）` };
    }
    return { pattern, files, batches: list, ok: true, reason: `归属批次 ${list.join('/')}` };
  }
  const missing = list.filter((b) => !declared.includes(b));
  if (missing.length) {
    return {
      pattern,
      files,
      batches: list,
      ok: false,
      reason: `该路径归属批次 ${list.join('/')}（含未声明 ${missing.join('/')}），不在声明批次 ${declared.join(',')}`,
    };
  }
  return { pattern, files, batches: list, ok: true, reason: `归属批次 ${list.join('/')}` };
}

// 展开 SEQ 项：支持 `675`、`675-689`、`675–689`、`675—689`。
export function expandSeq(raw) {
  const m = raw.match(/^(\d+)\s*[-–—]\s*(\d+)$/);
  if (!m) return [Number(raw)];
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (!Number.isInteger(a) || !Number.isInteger(b) || b < a) return [NaN];
  const out = [];
  for (let i = a; i <= b; i += 1) out.push(i);
  return out;
}

// 范围块解析：只认行首 `BATCH=`／`SEQ=`／`MUTATE=`，多行续写用行尾逗号。
export function parseScope(text) {
  const lines = text.split(/\r?\n/);
  const got = { BATCH: null, SEQ: [], MUTATE: [] };
  for (let i = 0; i < lines.length; i += 1) {
    const m = lines[i].match(/^(BATCH|SEQ|MUTATE)=(.*)$/);
    if (!m) continue;
    const [, key, raw] = m;
    if (key === 'BATCH') {
      got.BATCH = raw.trim();
      continue;
    }
    let body = raw.trim();
    while (body.endsWith(',') && i + 1 < lines.length) {
      i += 1;
      body += lines[i].trim();
    }
    for (const part of body.split(',')) {
      const v = part.trim();
      if (v) got[key].push(v);
    }
  }
  return got;
}

export function hasScope(text) {
  const s = parseScope(text);
  // SEQ 可以留空（纯基建单）；有没有块只看 BATCH 与 MUTATE。
  return Boolean(s.BATCH) && s.MUTATE.length > 0;
}

// 三判：BATCH 存在 / SEQ 属 BATCH / MUTATE 归属 == BATCH（多批次时归属须全部落在声明批次内）。
export function judgeScope(scope, approvals = []) {
  const { seqBatch, batches } = loadPlan();
  const pathSeqs = loadPathSeqs();
  const problems = [];
  let declared = [];
  if (!scope.BATCH) {
    problems.push('缺 BATCH=');
  } else {
    const parsed = parseBatchList(scope.BATCH);
    for (const p of parsed.problems) problems.push(p);
    declared = parsed.batches;
    for (const b of declared) {
      if (!batches.has(b)) problems.push(`BATCH=${b} 不在 ledger/BATCH_PLAN.csv`);
    }
  }
  if (scope.MUTATE.length === 0) problems.push('缺 MUTATE=');
  const batchArg = declared.length > 0 ? declared : scope.BATCH;
  const mutates = scope.MUTATE.map((p) => judgeMutate(p, batchArg, { seqBatch, pathSeqs }));
  // SEQ 只在「有 src/ 路径」时强制：纯基建单的 MUTATE 全在批外公共面，没有 seq 可写，
  // 逼它填一个假 seq 等于污染证据。带 src/ 的单缺 SEQ 仍 FAIL（C3 不松）。
  // 用同一套规范形判「是否落在 src/」：`tools/../src/x`、`SRC/x` 都算，不能只看字面前缀。
  const touchesSrc = mutates.some((r) => {
    const c = canonical(r.pattern);
    return !c.error && c.escaped === 0 && (c.segs[0] ?? '').toLowerCase() === 'src';
  });
  if (scope.SEQ.length === 0 && touchesSrc) problems.push('缺 SEQ=');
  const sequences = scope.SEQ.flatMap(expandSeq);
  for (const raw of scope.SEQ) {
    for (const seq of expandSeq(raw)) {
      if (!Number.isInteger(seq) || !seqBatch.has(seq)) {
        problems.push(`SEQ ${raw} 不在 ledger/BATCH_PLAN.csv`);
        continue;
      }
      const owner = seqBatch.get(seq);
      if (declared.length > 0 && !declared.includes(owner)) {
        const tail = declared.length === 1 ? `不是 ${declared[0]}` : `不在声明批次 ${declared.join(',')}`;
        problems.push(`SEQ ${seq} 归属 ${owner}，${tail}`);
      }
    }
  }
  // 多批次：每个声明批次都必须有本批真实 SEQ 锚点，禁止拿单批 seq 冒充全范围。
  if (declared.length > 1) {
    for (const b of declared) {
      if (!sequences.some((s) => seqBatch.get(s) === b)) {
        problems.push(`多批范围缺 ${b} 的真实 SEQ 锚点（不能用其他批次 seq 冒充）`);
      }
    }
  }
  const applicableApprovals = approvals.filter((approval) => {
    const aBatches = declaredBatches(approval.BATCH);
    if (aBatches.length === 0 || !aBatches.every((b) => declared.includes(b))) return false;
    if (declared.length > 1 && approval.SEQ.length === 0) return false;
    return approval.SEQ.every((seq) => sequences.includes(Number(seq)));
  });
  const usedApprovals = [];
  for (const r of mutates) {
    if (r.ok) continue;
    const approval = applicableApprovals.find(({ MUTATE }) => MUTATE.includes(r.pattern));
    if (approval) usedApprovals.push({ path: r.pattern, record: approval.record });
    else problems.push(`MUTATE ${r.pattern}：${r.reason}`);
  }
  return { problems, mutates, usedApprovals };
}

// 由 BATCH／SEQ／MUTATE 直接产出可粘贴的块（R7：主控不必记格式）。
export function emitScope({ batch, seq, mutate }) {
  const batchText = Array.isArray(batch) ? batch.join(',') : batch;
  return ['BATCH=' + batchText, 'SEQ=' + seq.join(','), 'MUTATE=' + mutate.join(',')].join('\n');
}

// 只给 MUTATE 时自动推 SEQ：取这些路径上所有用例 seq 中属于 batch 的那些（R7）。
export function deriveSeq(batch, mutate) {
  const { seqBatch } = loadPlan();
  const pathSeqs = loadPathSeqs();
  const out = new Set();
  const want = new Set(declaredBatches(batch));
  for (const p of mutate) {
    if (/^artifacts\/B\d{2}(\/|$)/.test(normPath(p))) continue; // 产物目录不带 seq，见 judgeMutate
    for (const f of expandMutate(p, pathSeqs)) {
      for (const s of pathSeqs.get(f) ?? []) {
        if (want.has(seqBatch.get(s))) out.add(s);
      }
    }
  }
  return [...out].sort((a, b) => a - b);
}
