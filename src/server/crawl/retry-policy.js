// 失败重试退避、自动重试上限与 running 僵尸超时的唯一权威策略（第 3/5 项单一表示）。
export const DEFAULT_MAX_AUTO_RETRIES = 5;
export const DEFAULT_RETRY_BASE_MS = 30_000;
export const DEFAULT_RETRY_MAX_MS = 30 * 60 * 1000;
export const DEFAULT_RUNNING_TIMEOUT_MS = 15 * 60 * 1000;

function retryBackoffMs(failCount, {
  baseMs = DEFAULT_RETRY_BASE_MS,
  maxMs = DEFAULT_RETRY_MAX_MS,
} = {}) {
  if (failCount <= 1) return 0;
  if (failCount === 2) return baseMs;
  const shift = Math.min(failCount - 3, 20);
  return Math.min(maxMs, baseMs * (2 ** shift));
}

export function evaluateRetry(task, {
  now,
  retriedInDrain = false,
  maxRetries = DEFAULT_MAX_AUTO_RETRIES,
  baseMs = DEFAULT_RETRY_BASE_MS,
  maxMs = DEFAULT_RETRY_MAX_MS,
}) {
  const fails = task.fail_count ?? 0;
  if (fails >= maxRetries) return { eligible: false, waitMs: null, exhausted: true };
  if (fails <= 1) {
    return retriedInDrain
      ? { eligible: false, waitMs: baseMs, exhausted: false }
      : { eligible: true, waitMs: 0, exhausted: false };
  }
  const delay = fails === 2 && !retriedInDrain
    ? 0
    : retryBackoffMs(fails, { baseMs, maxMs });
  if (delay <= 0) return { eligible: true, waitMs: 0, exhausted: false };
  const elapsed = Math.max(0, now - (task.updated_at ?? 0));
  if (elapsed >= delay) return { eligible: true, waitMs: 0, exhausted: false };
  return { eligible: false, waitMs: delay - elapsed, exhausted: false };
}
