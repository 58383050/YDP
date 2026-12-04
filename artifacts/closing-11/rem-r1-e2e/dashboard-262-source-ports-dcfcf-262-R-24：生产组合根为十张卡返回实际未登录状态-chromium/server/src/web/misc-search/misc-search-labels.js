// B09 第三段：结果页文案的唯一出处（状态、未查询原因；来源名在共享目录 misc-search-sources.json）。
// 文案只描述服务端返回的事实；未知原因保留原文，不臆造第四种说法。

export const VERDICT_LABELS = Object.freeze({
  verified: '已核实原创',
  conflict: '冲突',
  none: '未构成核实',
});

export const ATTEMPT_STATUS_LABELS = Object.freeze({
  ok: '已查询',
  unavailable: '未接入',
  limited: '受限',
  timeout: '超时',
  error: '出错',
});

export const NOT_QUERIED_REASONS = Object.freeze({
  stopped_after_verified: '已核实原创，停止后续查询',
});

// 原因词唯一词表：同一原因既可能出现在 attempt.reason，也可能落成图的 failure_reason。
export const REASON_LABELS = Object.freeze({
  not_connected: '未接入',
  rate_limited: '来源限流',
  deadline_exceeded: '查询超时',
  file_missing: '文件已不在原路径',
  source_failed: '来源查询失败',
});

export const IMAGE_STATUS_LABELS = Object.freeze({
  verified: '已核实',
  no_match: '未找到出处',
  conflict: '候选冲突',
  failed: '搜索失败',
  pending: '未处理',
});

// 候选类型：只描述来源返回的候选是什么，不改变其是否构成核实的判定（判定在 verify.js）。
export const CANDIDATE_KIND_LABELS = Object.freeze({
  original: '原创',
  reprint: '转载',
  similar: '相似图',
  same: '相同图',
});

export const ZONE_TITLES = Object.freeze({
  groups: '已核实画师',
  pending: '未处理',
  unknown: '未找到出处',
  conflict: '候选冲突',
  failed: '搜索失败',
});

export const VIEW_ARTIST_LABELS = Object.freeze({
  registered: '查看画师',
  unregistered: '核实并添加画师',
  disputed: '查看证据',
});

// 「查看画师」按钮旁的下一步提示（键与 view-artist.js 的 hint 一一对应）。
export const VIEW_ARTIST_HINTS = Object.freeze({
  unregistered: '下一步需在画师侧栏人工确认并添加；本页不新建画师',
});

// 未核实区（未找到/冲突/失败）进入既有核实流程的按钮文案。
export const VERIFY_ENTRY_LABEL = '进入既有核实';

export function labelOf(table, key) {
  if (key === null || key === undefined) return '';
  return table[key] ?? String(key);
}
