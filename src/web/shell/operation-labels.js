// B12-920（R-04）：底部全局操作提示条的唯一文案出处；组件与触发方只传键，不内联文案。
// type 与冻结原件 10037—10040 行 snackbarTypeMap 同口径（success / error），决定同源配色。
const OPERATION_MESSAGES = Object.freeze({
  downloadStarted: Object.freeze({ text: '开始下载', type: 'success', duration: 1000 }),
  coverPurged: Object.freeze({ text: '封面缓存已清理', type: 'success' }),
  coverPurgeFailed: Object.freeze({ text: '清理封面缓存失败', type: 'error' }),
  dpyMarked: Object.freeze({ text: 'DPY 标记已提交', type: 'success' }),
  dpyMarkFailed: Object.freeze({ text: 'DPY 标记提交失败', type: 'error' }),
  rescanQueued: Object.freeze({ text: '全量重扫已提交', type: 'success' }),
  rescanFailed: Object.freeze({ text: '全量重扫提交失败', type: 'error' }),
});

// 唯一生产消费方是 operation-notice.js；文案表本身不再对外导出。
export function operationMessage(key) {
  return OPERATION_MESSAGES[key] ?? null;
}
