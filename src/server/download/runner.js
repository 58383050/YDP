import { downloadSourceOf } from './source-of.js';
// 下载执行循环（713/714/715/R3）：独立图片任务并行；失败持续自动重试；无暂停/取消入口。
import { withExtension } from './naming.js';
import { discardUnreadable } from './unreadable.js';

export function createRunner({
  repo,
  transfer,
  write,
  schedule,
  clock,
  runEpoch,
  concurrency,
  retryDelayMs = 3000,
  targetPathFor = (task) => task.original_rel_path ?? task.target_rel_path,
  onWritten,
  onProgressClear,
  onUnreadable,
  onTaskSettled,
  isImportPending = () => false,
  observeActivity,
  cooldownRemaining = () => 0,
}) {
  const active = new Map();
  const controllers = new Map();
  const siteOf = task => task.source ?? downloadSourceOf(task.url);
  const count = site => active.get(site) ?? 0;
  const available = site => count(site) < (concurrency ?? Infinity);
  let started = false;
  const readyRetries = new Map();
  const retryPorts = new Map();

  function pump() {
    if (!started || isImportPending()) return;
    for (const [id, retry] of readyRetries) {
      readyRetries.delete(id);
      // F-04 r7：真正重发前核对原获授口的最新冷却期限；被后到的 429 延长则继续等待。
      const remaining = retry.port == null ? 0 : cooldownRemaining(retry.port);
      if (remaining > 0) {
        schedule(() => {
          readyRetries.set(id, retry);
          pump();
        }, remaining);
        continue;
      }
      const retried = retry.run();
      if (retried && retry.port != null) retryPorts.set(id, retry.port);
    }
    for (;;) {
      const task = repo.nextPending(row => (row.run_epoch == null || Number(row.run_epoch) === Number(runEpoch))
        && available(siteOf(row)));
      if (!task) break;
      const gatePort = retryPorts.get(task.id) ?? null;
      if (!repo.markRunning(task.id, clock())) continue;
      if (gatePort != null) retryPorts.delete(task.id);
      active.set(siteOf(task), count(siteOf(task)) + 1);
      const controller = new AbortController();
      controllers.set(task.id, controller);
      run(task, gatePort, controller);
    }
  }

  async function safeDiscard(staged) {
    try {
      await staged?.discard();
    } catch {
      /* 临时文件清理异常不得阻断任务状态流转与自动重试 */
    }
  }

  // 798/801 + F-05：交待确认前映射为领域 DTO，不把下载表内部列名泄漏到补回域。
  function unreadableDto(task) {
    return {
      taskId: task.id,
      artistId: task.artist_id,
      workId: task.work_id,
      pageKey: task.page_key ?? null,
      tier: task.tier ?? null,
      angle: task.angle ?? 0,
      versionId: task.version_id ?? null,
      targetRelPath: task.target_rel_path,
    };
  }

  // 798/801：字节完整但不可读的结果交待确认接手，任务置终态不再重试；
  // 接手失败或任务已被终止，则丢弃临时字节并回到普通失败路径。
  function settleUnreadable(task, current, err) {
    let adopted = false;
    if (current?.status === 'running') {
      try {
        adopted = onUnreadable?.(unreadableDto(task), err.unreadable, err.message) === true;
      } catch {
        adopted = false;
      }
    }
    if (!adopted) {
      discardUnreadable(err.unreadable);
      return false;
    }
    repo.settleUnreadable(task.id, clock());
    return true;
  }

  async function run(task, gatePort = null, controller) {
    let staged = null;
    try {
      const result = await transfer(task, { ...(gatePort == null ? {} : { gatePort }), signal: controller.signal });
      staged = result.staged ?? null;
      const current = repo.getTask(task.id);
      if (!current || current.status !== 'running' || (current.run_epoch != null && Number(current.run_epoch) !== Number(runEpoch))) {
        await safeDiscard(staged);
        staged = null;
        return;
      }
      const written = staged ? staged.commit() : write(task, result.bytes);
      staged = null;
      if (repo.complete(task.id, { fileSize: written.fileSize, now: clock() })) {
        onWritten?.(task, written);
      }
    } catch (err) {
      await safeDiscard(staged);
      const current = repo.getTask(task.id);
      if (err.unreadable && settleUnreadable(task, current, err)) return;
      if (!current || current.status !== 'running') return;
      const reason = String(err?.code || err?.message || 'download_failed');
      if (repo.recordFailure(task.id, clock(), reason)) {
        // GM-196：429 的 Retry-After 由端口池结算为剩余冷却期限，自动重试不得早于它。
        const delay = Math.max(retryDelayMs, Number(err?.retryAfterMs) || 0);
        schedule(() => {
          readyRetries.set(task.id, {
            port: err?.retryPort ?? null,
            run: () => {
              const retrying = repo.getTask(task.id);
              if (retrying?.original_ext != null) {
                const originalPath = withExtension(retrying.original_rel_path ?? retrying.target_rel_path, retrying.original_ext);
                repo.ensurePath(retrying.id, targetPathFor({ ...retrying, target_rel_path: originalPath }), clock());
              }
              return repo.retry(task.id, clock());
            },
          });
          pump();
        }, delay);
      }
    } finally {
      onProgressClear?.(task.id);
      onTaskSettled?.();
      active.set(siteOf(task), count(siteOf(task)) - 1);
      controllers.delete(task.id);
      pump();
    }
  }

  observeActivity?.(() => [...active.values()].reduce((total, n) => total + n, 0));
  return {
    start() {
      started = true;
      repo.resumeUnfinished(clock(), runEpoch);
      pump();
    },
    wake: pump,
    stop(taskId) {
      readyRetries.delete(taskId);
      retryPorts.delete(taskId);
      controllers.get(taskId)?.abort();
      pump();
    },
  };
}
