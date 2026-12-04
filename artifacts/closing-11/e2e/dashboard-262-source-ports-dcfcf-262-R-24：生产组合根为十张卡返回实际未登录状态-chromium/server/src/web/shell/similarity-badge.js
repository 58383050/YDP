// F13 的任务计数独立于通知卡未读计数。
const COUNTED = Object.freeze(['pending', 'running', 'failed_retryable']);

export function badgeState(taskStates) {
  if (taskStates.length === 0) return { count: 0, state: 'empty' };
  const count = taskStates.filter(({ status }) => COUNTED.includes(status)).length;
  const complete = taskStates.every(({ status, residual }) => status === 'completed' && !residual);
  return { count, state: complete ? 'green' : 'red' };
}
