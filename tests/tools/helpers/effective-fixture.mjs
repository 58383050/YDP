// 合成有效验收矩阵夹具：基于真实 ledger/rules.jsonl 的 1120 条 seq + 19 历史后发，
// 覆盖多条款拆分、重复、非验收元数据、全部覆盖、最新裁决与带引号/多行 CSV。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(fileURLToPath(new URL('../../..', import.meta.url)));

export function loadLedger() {
  return readFileSync(resolve(ROOT, 'ledger/rules.jsonl'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l));
}

export function csvCell(value) {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header, rows) {
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export const EFFECTIVE_HEADER = [
  '验收条款ID', '原始规则序号', '规则ID', '原始出处', '需求模块', '有效验收要求',
  '后发裁决依据', '验收计划', '新工程实现位置', '实际证据', '历史验收状态', '状态', '当前阶段',
];
export const COVERAGE_HEADER = ['来源ID', '来源类别', '处置', '有效条款ID', '替代条款ID', '说明'];

function clauseRow(id, seqRaw, ruleId, origin, requirement, status = '待复核', ruling = '—') {
  return [id, seqRaw, ruleId, origin, 'B03', requirement, ruling, '给定输入 → 期望输出', '—', '—', '—', status, '第二阶段'];
}

export function buildValidFixture(ledger = loadLedger()) {
  const eff = [];
  const cov = [];
  for (const rec of ledger) {
    const seq = rec.seq;
    const ruleId = rec.id ?? '（无编号）';
    const origin = `${rec.file}#${rec.index ?? seq}`;
    if (seq === 1) {
      eff.push(clauseRow('EA-0001', '1', ruleId, origin, '第一项义务：含逗号, 与引号 "示例"，\n以及第二行说明。'));
      eff.push(clauseRow('EA-0002', '1', ruleId, origin, '第二项独立义务：保留条件与例外。'));
      cov.push(['1', '原始1120', '映射', 'EA-0001;EA-0002', '—', '']);
    } else if (seq === 3) {
      eff.push(clauseRow('EA-NEW-1', '3', '新增', origin, '被覆盖后的有效义务：仅保留未被覆盖部分。', '待复核', '最新裁决'));
      cov.push(['3', '原始1120', '全部覆盖', '—', 'EA-NEW-1', '旧义务由新条款替代']);
    } else if (seq === 1119) {
      cov.push(['1119', '原始1120', '重复', 'EA-1118', '—', '与 seq 1118 指向同一有效条款，差异义务已并入']);
    } else if (seq === 1120) {
      cov.push(['1120', '原始1120', '非验收元数据', '—', '—', '效力/结案登记，无独立验收义务']);
    } else {
      eff.push(clauseRow(`EA-${seq}`, String(seq), ruleId, origin, `seq ${seq} 的有效验收要求：保留原文条件与负例。`));
      cov.push([String(seq), '原始1120', '映射', `EA-${seq}`, '—', '']);
    }
  }
  const posts = [
    'SUP-01', 'SUP-02', 'SUP-03', 'SUP-04', 'SUP-05', 'SUP-06', 'SUP-07', 'SUP-08',
    'SUP-09', 'SUP-10', 'SUP-11', 'SUP-12', 'SUP-13', 'SUP-14', 'SUP-15',
    'REQ-D019-1', 'REQ-D019-2', 'REQ-D019-3', 'REQ-D019-4',
  ];
  for (const id of posts) {
    eff.push(clauseRow(`EA-${id}`, id, id, `ledger/DECISION_LEDGER.md#${id}`, `${id} 的有效验收要求。`));
    cov.push([id, '历史后发', '映射', `EA-${id}`, '—', '']);
  }
  eff.push(clauseRow('EA-RULING-1', '新增', '新增', 'pending-user-requirements-20261219.md', '最新裁决新增独立义务。', '待复核', 'RULING-01'));
  cov.push(['RULING-01', '最新裁决', '映射', 'EA-RULING-1', '—', '']);
  return { effectiveText: toCsv(EFFECTIVE_HEADER, eff), coverageText: toCsv(COVERAGE_HEADER, cov), eff, cov };
}
