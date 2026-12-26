// 全量有效验收矩阵结构校验：只核结构、引用与覆盖账，不解析语义、不代替 Group 逐条审核。
// 输入约定（候选未最终交付前为显式结构契约，见 report-group-agents-validator-alignment.md）：
//   effective-acceptance.csv：验收条款ID、原始规则序号、规则ID、原始出处、需求模块、有效验收要求、
//     后发裁决依据、验收计划、新工程实现位置、实际证据、历史验收状态、状态、当前阶段
//   source-coverage.csv：来源ID、来源类别、处置、有效条款ID、替代条款ID、说明
import { readFileSync } from 'node:fs';
import { csvRecords } from './csv.mjs';

export const EFFECTIVE_COLUMNS = [
  '验收条款ID', '原始规则序号', '规则ID', '原始出处', '需求模块', '有效验收要求',
  '后发裁决依据', '验收计划', '新工程实现位置', '实际证据', '历史验收状态', '状态', '当前阶段',
];
export const COVERAGE_COLUMNS = ['来源ID', '来源类别', '处置', '有效条款ID', '替代条款ID', '说明'];
export const HISTORICAL_POST_IDS = [
  'SUP-01', 'SUP-02', 'SUP-03', 'SUP-04', 'SUP-05', 'SUP-06', 'SUP-07', 'SUP-08',
  'SUP-09', 'SUP-10', 'SUP-11', 'SUP-12', 'SUP-13', 'SUP-14', 'SUP-15',
  'REQ-D019-1', 'REQ-D019-2', 'REQ-D019-3', 'REQ-D019-4',
];
export const COVERAGE_CATEGORIES = ['原始1120', '历史后发', '最新裁决'];
export const COVERAGE_DISPOSITIONS = ['映射', '重复', '非验收元数据', '全部覆盖'];
const NEW_MARKER = '新增';
const EMPTY_MARKS = new Set(['', '—', '-', '－', 'N/A', '无']);
const SOURCE_TOTAL = 1120;

export function loadLedgerRecords(file) {
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l));
}

export function splitRefs(raw) {
  return String(raw ?? '')
    .split(/[;；,，、\n\r]+/)
    .map((s) => s.trim())
    .filter((s) => s && !EMPTY_MARKS.has(s));
}

export function parseSeqCell(raw) {
  const seqs = [];
  const tokens = [];
  const bad = [];
  for (const tok of String(raw ?? '').split(/[;；,，、/\s]+/).map((s) => s.trim()).filter((s) => s && !EMPTY_MARKS.has(s))) {
    if (/^\d+$/.test(tok)) {
      seqs.push(Number(tok));
      continue;
    }
    const m = /^(\d+)\s*[-–—]\s*(\d+)$/.exec(tok);
    if (m) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (b < a || b - a > SOURCE_TOTAL) {
        bad.push(tok);
        continue;
      }
      for (let i = a; i <= b; i += 1) seqs.push(i);
      continue;
    }
    tokens.push(tok);
  }
  return { seqs, tokens, bad };
}

function headerIndex(header) {
  const idx = new Map();
  const dups = [];
  header.forEach((h, i) => {
    if (!h) return;
    if (idx.has(h)) dups.push(h);
    else idx.set(h, i);
  });
  return { idx, dups };
}

function cellOf(record, idx, col) {
  const i = idx.get(col);
  return i === undefined ? '' : (record.cells[i] ?? '');
}

function normalizeSourceId(raw) {
  const t = String(raw ?? '').trim();
  const m = /^seq:(\d+)$/i.exec(t);
  const canonicalSeq = (digits) => digits.replace(/^0+(?=\d)/, '');
  if (m) return canonicalSeq(m[1]);
  return /^\d+$/.test(t) ? canonicalSeq(t) : t;
}

function blank(v) {
  return String(v ?? '').trim() === '';
}

function checkShape(records, headerLen) {
  const bad = [];
  for (const r of records) {
    if (r.cells.length !== headerLen) {
      bad.push(`第 ${r.rowNo} 行字段数 ${r.cells.length} ≠ 表头 ${headerLen}`);
    }
  }
  return bad;
}

export function validateEffectiveAcceptance({ effectiveText, coverageText, ledgerRecords }) {
  const buckets = {
    E0: [], E1: [], E2: [], E3: [], E4: [], E5: [], E6: [], E7: [], E8: [],
  };
  const ledgerSeqs = new Set(ledgerRecords.map((r) => r.seq));
  const uniqueLedger = ledgerSeqs.size === ledgerRecords.length;
  if (ledgerRecords.length !== SOURCE_TOTAL || !uniqueLedger
    || [...ledgerSeqs].some((s) => !Number.isInteger(s) || s < 1 || s > SOURCE_TOTAL)) {
    buckets.E0.push(`原始规则账应为 ${SOURCE_TOTAL} 条唯一 seq（实际 ${ledgerRecords.length} 条 / 唯一 ${ledgerSeqs.size}）`);
  }

  const eff = csvRecords(effectiveText);
  const cov = csvRecords(coverageText);
  for (const e of eff.errors) buckets.E1.push(`effective-acceptance.csv：${e}`);
  for (const e of cov.errors) buckets.E4.push(`source-coverage.csv：${e}`);

  // —— source-coverage 先解析，供 effective 的原始规则序号校验识别最新裁决来源 ID ——
  const covHead = headerIndex(cov.header);
  const covMissing = COVERAGE_COLUMNS.filter((c) => !covHead.idx.has(c));
  if (cov.header.length === 0) buckets.E4.push('source-coverage.csv 表头为空');
  if (covHead.dups.length) buckets.E4.push(`source-coverage.csv 表头重复：${[...new Set(covHead.dups)].join(' / ')}`);
  if (covMissing.length) buckets.E4.push(`source-coverage.csv 缺列：${covMissing.join(' / ')}`);
  const covColsOk = covMissing.length === 0;
  if (covColsOk) {
    for (const p of checkShape(cov.records, cov.header.length)) buckets.E4.push(p);
  }

  const effHead = headerIndex(eff.header);
  if (!effHead.idx.has('规则ID') && !effHead.idx.has('原始出处') && effHead.idx.has('规则ID/原始出处')) {
    effHead.idx.set('规则ID', effHead.idx.get('规则ID/原始出处'));
    effHead.idx.set('原始出处', effHead.idx.get('规则ID/原始出处'));
  }
  const effMissing = EFFECTIVE_COLUMNS.filter((c) => !effHead.idx.has(c));
  if (eff.header.length === 0) buckets.E1.push('effective-acceptance.csv 表头为空');
  if (effHead.dups.length) buckets.E1.push(`effective-acceptance.csv 表头重复：${[...new Set(effHead.dups)].join(' / ')}`);
  if (effMissing.length) buckets.E1.push(`effective-acceptance.csv 缺列：${effMissing.join(' / ')}`);
  const effColsOk = effMissing.length === 0;
  if (effColsOk) {
    for (const p of checkShape(eff.records, eff.header.length)) buckets.E1.push(p);
  }
  if (!effColsOk) {
    buckets.E2.push('有效矩阵表头缺列，无法校验独立ID/状态/必填字段');
    buckets.E3.push('有效矩阵表头缺列，无法校验原始规则序号');
  }
  if (!covColsOk) {
    buckets.E5.push('source-coverage 表头缺列，无法校验 1120 覆盖');
    buckets.E6.push('source-coverage 表头缺列，无法校验 19 历史后发');
    buckets.E8.push('source-coverage 表头缺列，无法校验处置约束');
  }

  // —— 有效矩阵行：唯一 ID、独立状态、必填字段、原始规则序号引用 ——
  const clauseIds = new Map();
  const statusCounts = {};
  const pendingSeqTokens = [];
  if (effColsOk) {
    if (eff.records.length === 0) buckets.E2.push('有效矩阵无验收条款');
    for (const r of eff.records) {
      const id = cellOf(r, effHead.idx, '验收条款ID').trim();
      if (!id) buckets.E2.push(`第 ${r.rowNo} 行缺验收条款ID`);
      else if (clauseIds.has(id)) buckets.E2.push(`验收条款ID 重复：${id}（第 ${clauseIds.get(id)} 行与第 ${r.rowNo} 行）`);
      else clauseIds.set(id, r.rowNo);
      const label = id || `第 ${r.rowNo} 行`;
      const status = cellOf(r, effHead.idx, '状态').trim();
      if (!status) buckets.E2.push(`${label} 缺独立状态`);
      else statusCounts[status] = (statusCounts[status] ?? 0) + 1;
      for (const col of ['原始规则序号', '规则ID', '原始出处', '需求模块', '有效验收要求', '验收计划', '当前阶段']) {
        if (blank(cellOf(r, effHead.idx, col))) buckets.E2.push(`${label} 缺「${col}」`);
      }
      const seqRaw = cellOf(r, effHead.idx, '原始规则序号');
      if (!blank(seqRaw)) {
        const parsed = parseSeqCell(seqRaw);
        if (parsed.seqs.length === 0 && parsed.tokens.length === 0 && parsed.bad.length === 0) {
          buckets.E3.push(`${label} 原始规则序号无有效引用`);
        }
        for (const b of parsed.bad) buckets.E3.push(`${label} 原始规则序号含非法区间「${b}」`);
        for (const s of parsed.seqs) {
          if (!ledgerSeqs.has(s)) buckets.E3.push(`${label} 原始规则序号 ${s} 不在 ledger/rules.jsonl`);
        }
        for (const tok of parsed.tokens) pendingSeqTokens.push({ label, tok });
      }
    }
  }

  // —— source-coverage 行：来源、类别、处置、引用、覆盖 ——
  const coveredOriginal = new Set();
  const coveredPost = new Set();
  const referencedClauses = new Set();
  const dispositionCounts = {};
  let latestRulingRows = 0;
  let covRowsForCheck = 0;
  if (covColsOk) {
    const seenSources = new Map();
    for (const r of cov.records) {
      covRowsForCheck += 1;
      const rawId = cellOf(r, covHead.idx, '来源ID').trim();
      const sid = normalizeSourceId(rawId);
      const label = sid || `第 ${r.rowNo} 行`;
      if (!sid) buckets.E4.push(`第 ${r.rowNo} 行缺来源ID`);
      else if (seenSources.has(sid)) buckets.E4.push(`来源ID 重复：${sid}（第 ${seenSources.get(sid)} 行与第 ${r.rowNo} 行）`);
      else seenSources.set(sid, r.rowNo);

      const category = cellOf(r, covHead.idx, '来源类别').trim();
      const disposition = cellOf(r, covHead.idx, '处置').trim();
      if (!COVERAGE_CATEGORIES.includes(category)) buckets.E4.push(`${label} 来源类别「${category}」越界`);
      if (!COVERAGE_DISPOSITIONS.includes(disposition)) buckets.E4.push(`${label} 处置「${disposition}」越界`);
      if (COVERAGE_DISPOSITIONS.includes(disposition)) {
        dispositionCounts[disposition] = (dispositionCounts[disposition] ?? 0) + 1;
      }

      if (/^\d+$/.test(sid)) {
        const seq = Number(sid);
        if (category !== '原始1120') buckets.E4.push(`${label} 为原始 seq，来源类别应为「原始1120」而非「${category}」`);
        if (!ledgerSeqs.has(seq)) buckets.E5.push(`来源ID ${sid} 不在 1120 条原始账本`);
        else coveredOriginal.add(seq);
      } else if (HISTORICAL_POST_IDS.includes(sid)) {
        if (category !== '历史后发') buckets.E4.push(`${label} 为历史后发，来源类别应为「历史后发」而非「${category}」`);
        coveredPost.add(sid);
      } else if (sid) {
        if (category !== '最新裁决') buckets.E4.push(`${label} 非 1120/19 历史后发，来源类别应为「最新裁决」而非「${category}」`);
        if (category === '最新裁决') latestRulingRows += 1;
      }

      const refs = splitRefs(cellOf(r, covHead.idx, '有效条款ID'));
      const alts = splitRefs(cellOf(r, covHead.idx, '替代条款ID'));
      const note = cellOf(r, covHead.idx, '说明').trim();
      for (const ref of [...refs, ...alts]) {
        if (!clauseIds.has(ref)) buckets.E7.push(`${label} 引用不存在的验收条款ID：${ref}`);
        else referencedClauses.add(ref);
      }
      if (disposition === '映射' && refs.length === 0) buckets.E8.push(`${label} 处置「映射」缺有效条款ID`);
      if (disposition === '重复') {
        if (refs.length !== 1) buckets.E8.push(`${label} 处置「重复」须指向同一有效条款（实有 ${refs.length} 个）`);
        if (!note) buckets.E8.push(`${label} 处置「重复」缺说明（差异有效义务）`);
      }
      if (disposition === '非验收元数据') {
        if (refs.length || alts.length) buckets.E8.push(`${label} 处置「非验收元数据」不得挂有效/替代条款ID`);
        if (!note) buckets.E8.push(`${label} 处置「非验收元数据」缺原因说明`);
      }
      if (disposition === '全部覆盖') {
        if (refs.length) buckets.E8.push(`${label} 处置「全部覆盖」不得保留旧有效条款ID`);
        if (alts.length === 0) buckets.E8.push(`${label} 处置「全部覆盖」缺替代条款ID`);
      }
    }
  }

  // —— 原始规则序号中的非数字引用：新增 / 19 历史后发 / source-coverage 中登记的最新裁决来源 ID ——
  const knownSourceIds = new Set([...coveredOriginal].map(String));
  for (const id of coveredPost) knownSourceIds.add(id);
  if (covColsOk) {
    for (const r of cov.records) {
      const sid = normalizeSourceId(cellOf(r, covHead.idx, '来源ID'));
      if (sid) knownSourceIds.add(sid);
    }
  }
  for (const { label, tok } of pendingSeqTokens) {
    if (tok === NEW_MARKER || HISTORICAL_POST_IDS.includes(tok) || knownSourceIds.has(tok)) continue;
    buckets.E3.push(`${label} 原始规则序号引用未知：${tok}`);
  }

  // —— 覆盖完整性：1120 原始 seq + 19 历史后发 ——
  const missingOriginal = [...ledgerSeqs].filter((s) => !coveredOriginal.has(s)).sort((a, b) => a - b);
  const missingPost = HISTORICAL_POST_IDS.filter((id) => !coveredPost.has(id));
  if (covColsOk && missingOriginal.length) {
    buckets.E5.push(`原始 1120 漏 ${missingOriginal.length} 条（首条 ${missingOriginal[0]}）`);
  }
  if (covColsOk && coveredOriginal.size !== ledgerSeqs.size) {
    buckets.E5.push(`原始覆盖 ${coveredOriginal.size}/${ledgerSeqs.size}`);
  }
  if (covColsOk && missingPost.length) {
    buckets.E6.push(`19 历史后发漏 ${missingPost.length} 条：${missingPost.slice(0, 5).join(' / ')}`);
  }
  if (effColsOk && covColsOk) {
    const orphan = [...clauseIds.keys()].filter((id) => !referencedClauses.has(id));
    if (orphan.length) buckets.E7.push(`有效条款未被 source-coverage 引用：${orphan.slice(0, 6).join(' / ')}${orphan.length > 6 ? ` 等 ${orphan.length} 条` : ''}`);
  } else {
    buckets.E7.push('表头缺列，无法校验条款引用');
  }

  const names = {
    E0: '原始规则账', E1: '有效矩阵 CSV/表头', E2: '有效条款独立ID/状态/必填',
    E3: '原始规则序号引用有效', E4: '来源覆盖 CSV/类别/处置',
    E5: '1120 源记录完整覆盖', E6: '19 历史后发覆盖',
    E7: '条款引用有效且无孤立条款', E8: '重复/元数据/全部覆盖处置约束',
  };
  const checks = Object.keys(names).map((k) => ({
    id: k,
    name: names[k],
    ok: buckets[k].length === 0,
    detail: buckets[k].length === 0 ? '' : buckets[k].slice(0, 3).join('；'),
  }));
  const problems = Object.keys(names).flatMap((k) => buckets[k].map((p) => `${k} ${p}`));
  const stats = {
    ledgerRecords: ledgerRecords.length,
    effectiveClauses: clauseIds.size,
    coverageRows: covRowsForCheck,
    originalCovered: coveredOriginal.size,
    postCovered: coveredPost.size,
    latestRulingRows,
    dispositionCounts,
    statusCounts,
  };
  return { problems, checks, stats };
}
