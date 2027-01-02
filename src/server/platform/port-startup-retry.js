// 启动/偶发端口探测的短期有限次快速重试（seq 239）。
// 职责边界：仅承接瞬时线路故障（network_error / isLineFault）后的短期定向补测调度，
// 不改 10 分钟稳态周期、不触发全池节点重排、不对 429/鉴权失败/IP 冲突/无凭据端口重试。
import { isLineFault } from './network-health.js';

export const FAST_RETRY_DELAYS_MS = Object.freeze([15_000, 30_000, 30_000]);
export const EMPTY_POOL_REFRESH_MS = 60_000;
export const STEADY_REFRESH_MS = 600_000;

export function isRetryablePortFailure({ exitLineFault = false, qualification = null }) {
  if (qualification?.qualified) return false;
  if (isLineFault(qualification?.probe)) return true;
  if (exitLineFault && (qualification?.probe == null || qualification.probe === 'ok')) return true;
  return false;
}

export function createPortStartupRetry({
  candidates,
  hasCredentials,
  observeExits,
  qualifyBatch,
  signal,
  delaysMs = FAST_RETRY_DELAYS_MS,
}) {
  // @state-holder port-startup-retry — bounded short-term retry schedule and exhausted ports.
  let timer = null;
  let round = 0;
  const pending = new Map();
  const exhausted = new Set();

  function clearTimer() {
    if (timer == null) return;
    clearTimeout(timer);
    timer = null;
  }

  function cancel() {
    round += 1;
    clearTimer();
    pending.clear();
  }

  function beginRound() {
    cancel();
  }

  function markQualified(port) {
    exhausted.delete(port);
    pending.delete(port);
    if (pending.size === 0) clearTimer();
  }

  function arm(expectedRound, attemptIndex) {
    clearTimer();
    if (signal?.aborted || expectedRound !== round || pending.size === 0) return;
    if (attemptIndex >= delaysMs.length) {
      for (const port of pending.keys()) exhausted.add(port);
      pending.clear();
      return;
    }
    timer = setTimeout(() => {
      timer = null;
      runAttempt(expectedRound, attemptIndex).catch((error) => {
        console.error('Pixiv port fast retry failed', error?.message ?? error);
      });
    }, delaysMs[attemptIndex]);
    timer.unref();
  }

  async function runAttempt(expectedRound, attemptIndex) {
    if (signal?.aborted || expectedRound !== round || pending.size === 0) return;
    const activeCandidates = new Set(candidates());
    const exitTargets = [];
    const ready = [];
    for (const [port, state] of [...pending.entries()]) {
      if (!activeCandidates.has(port) || !hasCredentials(port)) {
        pending.delete(port);
        continue;
      }
      if (state.needsExit) exitTargets.push(port);
      else ready.push(port);
    }
    if (exitTargets.length === 0 && ready.length === 0) return;

    const nextPending = new Map();
    if (exitTargets.length > 0) {
      const exitFaults = new Set();
      const results = await observeExits(exitTargets, signal, {
        onLineFault: (port) => exitFaults.add(port),
      });
      if (signal?.aborted || expectedRound !== round) return;
      const byPort = Array.isArray(results) ? new Map(results.map((item) => [item.port, item])) : null;
      for (const port of exitTargets) {
        if (!pending.has(port)) continue; // 已被并发手动核验恢复或撤销
        const row = byPort?.get(port);
        const registered = byPort ? Boolean(row?.registered) : !exitFaults.has(port);
        if (registered) {
          ready.push(port);
        } else if (exitFaults.has(port)) {
          nextPending.set(port, { needsExit: true });
        }
      }
    }

    // Manual qualification can complete while other ports are probing exits.
    const qualifyTargets = ready.filter(port => pending.has(port) && hasCredentials(port));
    if (qualifyTargets.length > 0) {
      const { outcomes } = await qualifyBatch(qualifyTargets);
      if (signal?.aborted || expectedRound !== round) return;
      for (const [port, result] of outcomes) {
        if (result?.qualified) {
          exhausted.delete(port);
          continue;
        }
        if (pending.has(port) && hasCredentials(port) && isLineFault(result?.probe)) {
          nextPending.set(port, { needsExit: false });
        }
      }
    }

    if (signal?.aborted || expectedRound !== round) return;
    for (const port of pending.keys()) {
      if (nextPending.has(port)) pending.set(port, nextPending.get(port));
      else pending.delete(port);
    }
    arm(expectedRound, attemptIndex + 1);
  }

  function schedule(entries) {
    if (signal?.aborted || !entries || entries.size === 0) return;
    const activeCandidates = new Set(candidates());
    pending.clear();
    for (const [port, state] of entries) {
      if (!activeCandidates.has(port) || !hasCredentials(port) || exhausted.has(port)) continue;
      pending.set(port, { needsExit: Boolean(state?.needsExit) });
    }
    if (pending.size > 0) arm(round, 0);
  }

  return { beginRound, schedule, markQualified, cancel };
}
