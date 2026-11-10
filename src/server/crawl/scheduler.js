// 任务与调度（seq 615/619/620 次落点、SUP-05 三档与插队；方案 §8.2）。
// 三档判定唯一实现（方案 §3.2-2）：输入只读 identity 勾选集查询（isSelected 经组合根注入）；
// 优先级变化只改调度次序（tier 字段），不触碰任务内容/进度/成果（D019-2）。
// 插队（D019-3）只发生在调度层：不打断进行中作品，作品边界落 yielding；无任何用户可操作的
// 暂停/取消/插队入口（PF-048/G03——本文件无此类导出）。
export function createScheduler({ repository, isSelected, clock }) {
  // D019-1 三档：当前勾选＝档 1；曾为档 1（创建时勾选）后取消勾选 → 降档 2，不取消不改内容，
  // 且降档不回退（tier 2 保持 2）；从未勾选＝档 3。tier 字段是「曾为档 1」的唯一持久化表示。
  function tierFor(task) {
    if (isSelected(task.artist_id)) return 1;
    return task.tier === 3 ? 3 : 2;
  }

  // 每次调度判定重算档位并持久化（只改 tier，其余字段不动——D019-2 断言位）。
  function reTier(task) {
    const tier = tierFor(task);
    if (tier !== task.tier) repository.updateTask(task.id, { tier });
    return tier;
  }

  return {
    // 三档判定不单独导出（无独立调用方——SUP-05 断言经 claimNext/atBoundary 的行为承载，
    // 判定本体即上方 tierFor，单一实现）。

    // 619：抓取任务正在进行时连续触发不重复创建相同任务——该画师存在进行中任务即返回既有行。
    ensureTask({ roundId, artistId, scope }) {
      const active = repository.findActiveTaskByArtist(artistId);
      if (active) return { task: active, created: false };
      const task = repository.createTask({
        roundId,
        artistId,
        tier: isSelected(artistId) ? 1 : 3,
        scope,
        now: clock(),
      });
      return { task, created: true };
    },

    // 取下一个可执行任务：候选集合＝queued＋yielding，档位升序、同档按 id 升序（FIFO，
    // listTasksByStatus 已按 id 序迭代，同档首个即最小 id）。yielding 参与优先级选择——
    // 高档结束后下一次认领即接续让位任务（D019-3），且先于更低档排队任务；
    // 按已持久化进度续跑，不重抓（engine 侧游标语义）。
    claimNext() {
      let best = null;
      for (const task of repository.listTasksByStatus(['queued', 'yielding'])) {
        const tier = reTier(task);
        if (!best || tier < best.tier) best = { task, tier };
      }
      if (!best) return null;
      repository.updateTask(best.task.id, { status: 'running' });
      return repository.getTask(best.task.id);
    },

    // D019-3 插队点＝作品（图片）步进边界：存在更高档排队任务时，当前任务落 yielding
    // （进度由 engine 在边界先行持久化），返回 true 表示本轮到此让位。
    atBoundary(task) {
      const higher = repository
        .listTasksByStatus(['queued'])
        .some((t) => reTier(t) < task.tier);
      if (!higher) return false;
      repository.updateTask(task.id, { status: 'yielding' });
      return true;
    },

    complete(taskId) {
      repository.updateTask(taskId, { status: 'done' });
    },

    // 615：失败任务独立自动重试——落失败事件（133 事件面）后置 failed_retryable；
    // 不阻塞其他画师任务（调度按 claimNext 逐任务推进，单任务失败只终结本轮执行）。
    failRetryable(task, reason) {
      repository.appendTaskEvent({ taskId: task.id, ts: clock(), kind: 'failure', detail: { reason } });
      repository.updateTask(task.id, { status: 'failed_retryable', failCount: task.fail_count + 1 });
    },

    // 616/621：重启恢复——running/yielding（进程中断残留）全部回队列，按已持久化进度续跑，
    // 不重复已完成工作；failed_retryable 由下一次 drain 重试。
    recover() {
      for (const task of repository.listTasksByStatus(['running', 'yielding'])) {
        repository.updateTask(task.id, { status: 'queued' });
      }
    },
  };
}
