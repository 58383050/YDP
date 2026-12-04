// 任务在办三态（717/718/733）：下载域内唯一出处。
// 任务表有效任务查询（repository）与面板进度投影（panel）共用，不各记一份。
export const ACTIVE_STATUSES = Object.freeze(['pending', 'running', 'failed']);

export function isActiveStatus(status) {
  return ACTIVE_STATUSES.includes(status);
}
