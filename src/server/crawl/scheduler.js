// 阶段标注（261-09/10 唯一实现）：给确定落库写点的异常打上 failureStage，交唯一写者
// failRetryable 落 detail.type。同步写同步返回/同步抛，异步取数捕获 Promise 拒绝——
// 同一函数服务 engine 编排层（import 消费）与本模块让位边界（atBoundary 直接消费）。
export function stage(failureStage, fn) {
  const failed = (err) => {
    const tagged = err instanceof Error ? err : new Error(String(err));
    // 最内层阶段最具体：嵌套 stage（如取数回调里的落库）不得被外层阶段改写失败类型。
    if (tagged.failureStage == null) tagged.failureStage = failureStage;
    throw tagged;
  };
  try {
    const result = fn();
    return result instanceof Promise ? result.catch(failed) : result;
  } catch (err) {
    return failed(err);
  }
}

// 任务与调度（seq 615/619/620 次落点、SUP-05 三档与插队；方案 §8.2）。
// 三档判定唯一实现（方案 §3.2-2）：输入只读 identity 勾选集查询（isSelected 经组合根注入）；
// 优先级变化只改调度次序（tier 字段），不触碰任务内容/进度/成果（D019-2）。
// 插队（D019-3）只发生在调度层：不打断进行中作品，作品边界落 yielding；无任何用户可操作的
// 暂停/取消/插队入口（PF-048/G03——本文件无此类导出）。
export function createScheduler({ repository, isSelected, selectionSnapshot, clock }) {
  // D019-1 三档：当前勾选＝档 1；曾为档 1（创建时勾选）后取消勾选 → 降档 2，不取消不改内容，
  // 且降档不回退（tier 2 保持 2）；从未勾选＝档 3。tier 字段是「曾为档 1」的唯一持久化表示。
  function tierFor(task, selected) {
    if (selected(task.artist_id)) return 1;
    return task.tier === 3 ? 3 : 2;
  }

  // 每次调度判定重算档位并持久化（只改 tier，其余字段不动——D019-2 断言位）。
  function reTier(task, selected, write = (fn) => fn()) {
    const tier = tierFor(task, selected);
    if (tier !== task.tier) write(() => repository.updateTask(task.id, { tier }));
    return tier;
  }

  // 133/306：开放故障链状态——按事件 id 序扫描该任务全部事件：恢复事件关闭当前链
  // （chainId 归零、已闭合链数 +1）；失败事件携带/延续链 id。返回 { chainId, closed }：
  // chainId 非 null 表示存在开放链（重试再失败复用它；完成时以恢复事件确认并关闭）。
  function openChain(taskId) {
    const state = { chainId: null, closed: 0 };
    for (const e of repository.listTaskEvents(taskId)) {
      if (e.kind === 'failure') state.chainId = e.detail?.chainId ?? state.chainId;
      else if (e.kind === 'recovery') { state.closed += 1; state.chainId = null; }
    }
    return state;
  }

  return {
    // Read the current selection at each artist boundary, retaining FIFO within an artist.
    *prioritizeArtists(rows, artistOf) {
      const waiting = Map.groupBy(rows, artistOf);
      for (const queue of waiting.values()) queue.reverse();
      while (waiting.size) {
        const snapshot = selectionSnapshot?.();
        const preferred = snapshot
          ? snapshot.values().find(id => waiting.has(id))
          : waiting.keys().find(id => isSelected(id));
        const id = preferred ?? waiting.keys().next().value;
        const queue = waiting.get(id);
        yield queue.pop();
        if (!queue.length) waiting.delete(id);
      }
    },
    // 三档判定不单独导出（无独立调用方——SUP-05 断言经 claimNext/atBoundary 的行为承载，
    // 判定本体即上方 tierFor，单一实现）。

    // 619：抓取任务正在进行时连续触发不重复创建相同任务——同轮同画师复用已有任务，独立轮次各自推进。
    ensureTask({ roundId, artistId, scope, firstOnly = false }) {
      const active = repository.findActiveTaskByArtist(artistId, roundId);
      if (active) {
        if (scope !== 'full_history' || active.scope === scope) return { task: active, created: false };
        const patch = { scope };
        if (firstOnly && active.status === 'queued' && !active.progress_json) {
          patch.progressJson = JSON.stringify({ firstOnly });
        }
        return { task: repository.updateTask(active.id, patch), created: false };
      }
      const task = repository.createTask({
        roundId,
        artistId,
        tier: isSelected(artistId) ? 1 : 3,
        scope,
        now: clock(),
      });
      const queued = firstOnly ? repository.updateTask(task.id, { progressJson: JSON.stringify({ firstOnly }) }) : task;
      return { task: queued, created: true };
    },

    // 取下一个可执行任务：候选集合＝queued＋yielding，档位升序、同档按 id 升序（FIFO，
    // 同档首个即最小 id）。yielding 参与优先级选择——
    // 高档结束后下一次认领即接续让位任务（D019-3），且先于更低档排队任务；
    // 按已持久化进度续跑，不重抓（engine 侧游标语义）。
    claimNext(eligible = () => true, cursor) {
      const limit = 32;
      if (!cursor?.tier) {
        const snapshot = selectionSnapshot?.();
        const selected = snapshot ? id => snapshot.has(id) : isSelected;
        for (const row of repository.queuedPriorities(snapshot)) reTier(row, selected);
      }
      let tier = cursor?.tier ?? 1;
      let after = cursor?.after ?? 0;
      while (tier <= 3) {
        const page = repository.claimPage(tier, after, limit);
        for (const task of page) {
          if (eligible(task, tier)) return repository.updateTask(task.id, { status: 'running', updatedAt: clock() });
        }
        if (page.length === limit) {
          after = page.at(-1).id;
          if (cursor) {
            Object.assign(cursor, { tier, after });
            return null;
          }
        } else {
          tier++;
          after = 0;
        }
      }
      if (cursor) cursor.tier = null;
      return null;
    },

    // D019-3 插队点＝作品（图片）步进边界：存在更高档排队任务时，当前任务落 yielding
    // （进度由 engine 在边界先行持久化），返回 true 表示本轮到此让位。
    atBoundary(task, {
      competes = () => true, defer = false, queuedRows = null, cachedResult = undefined,
    } = {}) {
      if (task.tier === 1) return false;
      if (cachedResult !== undefined) {
        if (cachedResult && !defer) stage('save', () => repository.updateTask(task.id, { status: 'yielding', updatedAt: clock() }));
        return cachedResult;
      }
      const snapshot = selectionSnapshot?.();
      const selected = snapshot ? id => snapshot.has(id) : isSelected;
      const higher = (queuedRows ?? repository.queuedPriorities(snapshot, task.tier))
        .some(row => reTier(row, selected, write => stage('save', write)) < task.tier && competes(row));
      if (!higher) return false;
      if (!defer) stage('save', () => repository.updateTask(task.id, { status: 'yielding', updatedAt: clock() }));
      return true;
    },

    complete(taskId) {
      // 133/306：真实完成确认恢复——仅当该任务存在开放故障链（最后一次恢复事件之后
      // 还有失败事件）才落恢复事件，链关联与失败侧同一 chainId；无失败史不臆造恢复。
      const { chainId } = openChain(taskId);
      if (chainId != null) {
        repository.appendTaskEvent({
          taskId,
          ts: clock(),
          kind: 'recovery',
          detail: { reason: 'recovered', chainId },
        });
      }
      repository.updateTask(taskId, { status: 'done', updatedAt: clock() });
    },

    // 615：失败任务独立自动重试——落失败事件（133 事件面）后置 failed_retryable；
    // 不阻塞其他画师任务（调度按 claimNext 逐任务推进，单任务失败只终结本轮执行）。
    failRetryable(task, reason, type, source = null) {
      // 133/306：同一故障链可验证关联＝chainId（唯一权威在本文件）。链＝同任务内最后
      // 一次恢复事件之后的连续失败事件；重试再失败复用开放链 chainId，新链以
      // task-<id>-chain-<已闭合链数+1> 命名（确定性，不随机器随机）。
      // 261-09/10：type＝调用方按真实失败阶段显式传入的类型（抓取取数/封面获取/写盘保存，
      // 三类可区分），不由 reason 字符串猜；随 detail 落账，供时间线按类型选标签。
      // 本批无「原图下载」执行路径，不设第四类失败标签（F04 不留不可达分支）。
      const { chainId, closed } = openChain(task.id);
      const now = clock();
      repository.appendTaskEvent({
        taskId: task.id,
        ts: now,
        kind: 'failure',
        detail: { reason, type, source, chainId: chainId ?? `task-${task.id}-chain-${closed + 1}` },
      });
      repository.updateTask(task.id, { status: 'failed_retryable', failCount: task.fail_count + 1, updatedAt: now });
    },

    // 超时僵尸回收：超过 runningTimeoutMs 无进展更新的 running 任务按唯一失败写者回收为
    // failed_retryable（带 running_timeout 事件与退避/上限保护），同时清理孤立僵尸重扫条目。
    reclaimStaleRunning(timeoutMs) {
      if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return { tasks: [], rescans: [] };
      const now = clock();
      const cutoff = now - timeoutMs;
      const tasks = [];
      for (const stale of repository.listStaleRunningTasks?.(cutoff) ?? []) {
        const current = repository.getTask(stale.id);
        if (!current || current.status !== 'running' || current.updated_at > cutoff) continue;
        this.failRetryable(current, 'running_timeout', null);
        tasks.push(current);
      }
      const rescans = repository.reclaimStaleRescans?.(cutoff, now) ?? [];
      return { tasks, rescans };
    },

    // 616/621：重启恢复——running/yielding（进程中断残留）全部回队列，按已持久化进度续跑，
    // 不重复已完成工作；failed_retryable 由下一次 drain 重试。
    recover() {
      repository.requeueInterrupted(clock());
    },
  };
}
