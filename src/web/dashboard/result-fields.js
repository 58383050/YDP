// D009、D011 共用来源指标和逐条证据的呈现口径。
import { KPI_LABELS, LAST_ROUND_DETAIL_FIELDS, TASK_UNKNOWN, failureLabel } from './labels.js';
import { SOURCE_FIELDS, sourceDetailFields, sourceFieldText } from './source-labels.js';
import { formatVerifiedAt, formatWithUnit } from './format.js';

const units = {
  newPages: KPI_LABELS.newPages.unit, completeWorks: KPI_LABELS.completeWorks.unit,
  partialWorks: KPI_LABELS.partialWorks.unit, checked: '条', retained: '条',
  dupPages: '页', pendingPages: '页', validDetail: '个', basicDetail: '个',
};
const states = {
  candidate: '候选', gate_pending: '待确认', released: '已发布', partial_released: '部分发布',
  checked: '已检查', pending_settle: '待结算', settled: '已结算', reopen: '重新结算',
};
const names = {
  participation: '开始抓取', source_fetched: '已取数', observation: '来源状态',
  work: '作品', recovery: '恢复', p_valid_detail: '详情核查',
};

function recordText(row, key) {
  const parts = [formatVerifiedAt(row.ts) ?? TASK_UNKNOWN];
  if (row.taskId != null) parts.push('任务 #' + row.taskId);
  if (row.id != null) parts.push('事件 #' + row.id);
  if (row.chainId) parts.push(row.chainId);
  if (row.reason) parts.push(row.reason);
  if (row.kind === 'work' || row.kind === 'p_valid_detail') {
    parts.push(key + 'ID ' + (row.sourcePid ?? TASK_UNKNOWN));
    if (row.workId != null) parts.push('作品 #' + row.workId);
    if (row.kind === 'work') parts.push(states[row.status] ?? TASK_UNKNOWN, states[row.settlement] ?? TASK_UNKNOWN);
    else {
      parts.push('基本详情 ' + (row.basic == null ? TASK_UNKNOWN : row.basic ? '有效' : '无效'));
      parts.push(sourceFieldText('pageInfo', { complete: row.pagesComplete, total: row.pagesTotal }));
    }
  }
  if (row.kind === 'observation') {
    parts.push('UID ' + row.uid, sourceFieldText('reason', row.outcome));
    if (row.exhausted != null) parts.push(sourceFieldText('done', row.exhausted ? 'finished' : 'unfinished'));
    for (const field of ['boundary', 'cursor', 'processed', 'total', 'evidence']) {
      if (row[field] == null) continue;
      parts.push(SOURCE_FIELDS[field === 'total' ? 'candidates' : field] + ' ' + sourceFieldText(field, row[field]));
    }
  }
  return parts.join(' · ');
}

export function evidenceRows(records = [], key) {
  return records.map((row, index) => ({
    key: 'record-' + index,
    label: row.kind === 'failure' ? (row.type == null ? '失败' : failureLabel(row.type)) : names[row.kind],
    text: recordText(row, key),
  }));
}

export function resultFields(key, fields, evidence) {
  const labels = sourceDetailFields({ ...LAST_ROUND_DETAIL_FIELDS, retained: SOURCE_FIELDS.retained }, fields);
  const rows = Object.keys(fields).filter(k => k in labels).map(k => ({
    key: k, label: labels[k],
    text: k in units ? formatWithUnit(fields[k], units[k]) ?? TASK_UNKNOWN : sourceFieldText(k, fields[k]),
  }));
  for (const page of fields.pidPages ?? []) {
    rows.push({ key: 'pid-' + page.pid, label: 'PID ' + page.pid, text: sourceFieldText('pageInfo', page) });
  }
  return rows.concat(evidenceRows(evidence, key));
}
