// 显式授权记录解析：当前主控通过 CLI 传入仓库内记录，结构化 BATCH/SEQ/MUTATE；
// 工具只核记录与范围的结构关联，不推断真实授权是否成立。
import { existsSync, realpathSync, readFileSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { ROOT, canonical, expandSeq, loadPlan, parseBatchList, parseScope } from './scope.mjs';

const EVIDENCE_PREFIXES = ['artifacts/'];
const READ_ONLY_PREFIXES = ['_intake/', 'sources/frozen/'];

function normalizeRecordPath(recordPath) {
  const raw = String(recordPath ?? '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (raw.split('/').includes('..')) return null;
  const resolved = resolve(ROOT, raw);
  const relativePath = relative(ROOT, resolved).split('\\').join('/');
  if (!raw || relativePath.startsWith('..') || /^([a-zA-Z]:)/.test(relativePath) || relativePath.startsWith('/')) return null;
  return relativePath;
}

function isApprovalRecordAllowed(relativePath) {
  if (!relativePath) return false;
  const norm = relativePath.replace(/\\/g, '/').toLowerCase();
  if (!EVIDENCE_PREFIXES.some((prefix) => norm.startsWith(prefix))) return false;
  if (READ_ONLY_PREFIXES.some((prefix) => norm.startsWith(prefix))) return false;
  const c = canonical(norm);
  if (c.error || c.escaped > 0) return false;
  const segments = c.segs.map((segment) => segment.toLowerCase());
  if (segments.some((segment) => segment.includes('*'))) return false;
  const absolute = resolve(ROOT, relativePath);
  if (!existsSync(absolute)) return false;
  try {
    const real = realpathSync(absolute);
    const realRelative = relative(ROOT, real).split('\\').join('/');
    if (realRelative.startsWith('..') || /^([a-zA-Z]:)/.test(realRelative) || realRelative.startsWith('/')) return false;
    return statSync(real).isFile();
  } catch {
    return false;
  }
}

function approvalRecordProblems(scope) {
  const { seqBatch, batches } = loadPlan();
  const problems = [];
  const parsed = parseBatchList(scope.BATCH);
  problems.push(...parsed.problems);
  if (parsed.batches.length === 0) problems.push('缺 BATCH=');
  for (const batch of parsed.batches) {
    if (!batches.has(batch)) problems.push(`BATCH=${batch} 不在 ledger/BATCH_PLAN.csv`);
  }
  if (scope.MUTATE.length === 0) problems.push('缺 MUTATE=');
  if (parsed.batches.length > 1 && scope.SEQ.length === 0) problems.push('多批批准记录缺 SEQ=');
  const touchesSrc = scope.MUTATE.some((raw) => {
    const c = canonical(String(raw).replace(/\\/g, '/'));
    return !c.error && c.escaped === 0 && (c.segs[0] ?? '').toLowerCase() === 'src';
  });
  if (touchesSrc && scope.SEQ.length === 0) problems.push('缺 SEQ=');
  const anchors = new Set();
  for (const raw of scope.SEQ) {
    const expanded = expandSeq(raw);
    if (expanded.length === 0) problems.push(`SEQ ${raw} 非法`);
    for (const seq of expanded) {
      if (!Number.isInteger(seq) || !seqBatch.has(seq)) {
        problems.push(`SEQ ${raw} 不在 ledger/BATCH_PLAN.csv`);
      } else if (parsed.batches.length > 0 && !parsed.batches.includes(seqBatch.get(seq))) {
        problems.push(`SEQ ${seq} 归属 ${seqBatch.get(seq)}，不在批准批次 ${parsed.batches.join(',')}`);
      } else {
        anchors.add(seqBatch.get(seq));
      }
    }
  }
  if (parsed.batches.length > 1) {
    for (const batch of parsed.batches) {
      if (!anchors.has(batch)) problems.push(`多批批准记录缺 ${batch} 的真实 SEQ 锚点`);
    }
  }
  for (const raw of scope.MUTATE) {
    const normRaw = String(raw).replace(/\\/g, '/');
    if (!normRaw || /[\u0000-\u001f]/.test(normRaw)) {
      problems.push(`MUTATE ${JSON.stringify(raw)} 是非法路径`);
      continue;
    }
    if (normRaw.endsWith('/')) {
      problems.push(`MUTATE ${normRaw} 不是具体文件路径`);
      continue;
    }
    if (normRaw.split('/').includes('..')) {
      problems.push(`MUTATE ${normRaw} 含路径穿越`);
      continue;
    }
    if (/^[a-zA-Z]:\//.test(normRaw) || normRaw.startsWith('/')) {
      problems.push(`MUTATE ${normRaw} 是仓库外路径`);
      continue;
    }
    const c = canonical(normRaw);
    if (c.error) {
      problems.push(`MUTATE ${normRaw}：${c.error}`);
      continue;
    }
    if (c.escaped > 0) {
      problems.push(`MUTATE ${normRaw} 是仓库外路径`);
      continue;
    }
    const norm = c.segs.join('/');
    if (norm === '') {
      problems.push(`MUTATE ${normRaw} 是非法路径`);
      continue;
    }
    if (c.segs.some((segment) => segment.includes('*'))) {
      problems.push(`MUTATE ${norm} 不得使用通配批准路径`);
      continue;
    }
    if (READ_ONLY_PREFIXES.some((prefix) => norm.toLowerCase().startsWith(prefix))) {
      problems.push(`MUTATE ${norm} 属只读分区，不能作为批准路径`);
      continue;
    }
  }
  return problems;
}

export function loadApprovalRecords(recordPaths) {
  const records = [];
  for (const rawPath of recordPaths) {
    const path = normalizeRecordPath(rawPath);
    if (!isApprovalRecordAllowed(path)) {
      throw new Error(`approval-record ${rawPath}: 须为仓库内明确证据目录的单个现存文件`);
    }
    const scope = parseScope(readFileSync(resolve(ROOT, path), 'utf8'));
    const problems = approvalRecordProblems(scope);
    if (problems.length > 0) {
      throw new Error(`approval-record ${path}: ${problems.join('；')}`);
    }
    records.push({ ...scope, record: path });
  }
  return records;
}
