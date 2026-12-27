export function bindingFailureMessage(reason, action = '确认') {
  if (reason === 'candidate_not_found') return `${action}失败，未找到该候选账号，请重新搜索。`;
  if (reason === 'candidate_not_pending') return `${action}未生效，该候选已处理，请刷新后查看。`;
  if (reason === 'source_changed') return `${action}失败，账号归属已变化，请重新核对。`;
  if (reason && /[\u4e00-\u9fff]/.test(reason)) return reason;
  return `${action}未生效，请核对候选状态。`;
}
