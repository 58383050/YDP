// B05 M5 前端会话（方案 §2.6）：完成事实的一次性消费与视图刷新分离的唯一编排。
// SSE 仍是 shell/panel-stream.js 的唯一 EventSource；本文件只消费 main.js 转发的事件。
// 单一消费契约（R2-B06）：① 响应到达后按**当前范围**判定，跨画师切换即不消费、不写游标、
// 不提交视图回调；② 视图应用按 Promise 真实结果续跑，未应用成功不写游标、不发完成通知，
// 由正常入口（勾选变化／下一次事件）重试；③ 视图只收到「整轮完成」信号（无参回调）并一律回顶（GM-319），
// `reordered`＝本轮整条画师瀑布流是否真的重排，由服务端完成时唯一算出（runner 的 reorderedBy，
// 落 similarity_round.reordered）；前端只透传本轮事实，不自行比较任何可见序。只进通知载荷供
// GM-320 文案，不得向视图传旗标，避免视图再长出按重排决定保位的分支。
// 持久游标＝**该画师「升序未读列表中已连续处理完的最大 completed_seq」**（方案 §2.6 ②③）：
// completed_seq 是服务端全局序、画师只占其中一段稀疏子集，「连续」按升序列表位置判定、不按数字
// 差 1 判定；SSE 事件只作触发，游标只在按序消费批次里逐轮成功后推进，任一轮失败即停。
// 一次性消费的唯一判重账是本会话的 `consumedRounds`（第 684 行）：消费以 roundId 为唯一键，
// **不以游标为过滤器**。持久游标只承担「不重放历史」与跨断线补取；两个会话共享同一游标时，
// 任一会话都不得因另一个会话先写游标而漏交付该轮。会话内同一轮仍只消费一次。
// SSE 完成事件到达即按 roundId 入 `pendingCompletions` 成为待办（只存 roundId、不存 seq）；
// flush 先按 roundId 逐条核对待办，待办清空后再走升序批次——游标未建立时待办原样保留、不提前消费。
import { readSimilarityCursor, writeSimilarityCursor, isInScope } from './similarity-model.js';
import { fetchSimilarityRound, fetchCompletedRoundsSince } from './similarity-api.js';

// 补取批次的取数上限（§2.6 ②）：取数面按 completedSeq 升序 LIMIT 返回未读行。
const BATCH_LIMIT = 20;

export function createSimilaritySession({
  fetchRound = fetchSimilarityRound,
  fetchSince = fetchCompletedRoundsSince,
  storage = globalThis.localStorage,
  selectedArtists,
  subscribeSelectionChanged,
  notify,
}) {
  const pendingRefresh = new Map(); // artistId -> [{ roundId, attempts, phase, fact? }]
  const refreshRetryTimers = new Map(); // artistId -> timer
  const consumedRounds = new Map(); // artistId -> Set<roundId>（本会话唯一判重账）
  const pendingCompletions = new Map(); // artistId -> Set<roundId>（SSE 完成事件待办；只存 roundId）
  let flushChain = Promise.resolve();
  let appliedSubscribers = new Set();
  let started = false;

  function cursorOf(artistId) {
    return readSimilarityCursor(storage, artistId);
  }

  // 视图应用的唯一出口：逐个订阅者按真实 Promise 结果续跑，任一失败即整体未应用。
  // 订阅者一律无参调用：完成事实只作「该回顶了」的信号，重排旗标不进视图侧（GM-319/320）。
  // 零订阅者＝没有任何视图在消费完成事实，同样判未应用（不写游标、不提交完成事实），
  // 事实留在待重放队列等视图接上——不得把「没人接」当成「已应用」（R2-B06/N-04）。
  async function applyToViewers() {
    if (appliedSubscribers.size === 0) return false;
    for (const cb of appliedSubscribers) {
      let ok = false;
      try {
        ok = (await cb()) === true;
      } catch {
        ok = false;
      }
      if (!ok) return false;
    }
    return true;
  }

  function inScope(artistId) {
    return isInScope(artistId, selectedArtists?.() ?? []);
  }

  // 游标推进的唯一函数、一条规则（方案 §2.6 ③ S-02）：按升序未读列表位置判定连续性——
  // 从 c 起逐项前进，只在该项 roundId ∈ 本次走查的已解决集合时把游标推到该项 completedSeq，
  // 遇到未解决项立即停止。待办分支只把轮交给 consumeRound，不在此直接赋值游标。
  function advanceCursor(artistId, c, orderedUnread, resolvedRoundIds) {
    let next = c;
    for (const round of orderedUnread) {
      if (!resolvedRoundIds.has(round.roundId)) break;
      next = round.completedSeq;
    }
    if (next > c) writeSimilarityCursor(storage, artistId, next);
  }

  // 失败轮的唯一去处：核证未过→verify 槽（下次重试重新核证）；已核证只差视图→view 槽（带事实，不重取）。
  function queueForRetry(artistId, roundId, { fact = null, attempts = 0 } = {}) {
    const rows = pendingRefresh.get(artistId) ?? [];
    const existing = rows.find((item) => item.roundId === roundId);
    const nextAttempts = existing ? existing.attempts + 1 : attempts;
    if (!existing) {
      rows.push({ roundId, attempts: nextAttempts, phase: fact ? 'view' : 'verify', ...(fact ? { fact } : {}) });
      pendingRefresh.set(artistId, rows);
      return;
    } else {
      existing.attempts = nextAttempts;
      existing.phase = fact ? 'view' : 'verify';
      if (fact) existing.fact = fact;
      else delete existing.fact;
    }
    pendingRefresh.set(artistId, rows);
  }

  function dropRetry(artistId, roundId) {
    const rows = pendingRefresh.get(artistId);
    if (!rows) return;
    pendingRefresh.set(artistId, rows.filter((item) => item.roundId !== roundId));
  }

  function scheduleHead(artistId) {
    scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);
  }

  // 重试槽只推进队首：队首失败即停，槽内顺序即该画师升序未读列表的位置顺序。
  async function replayHead(artistId) {
    const item = (pendingRefresh.get(artistId) ?? [])[0];
    if (!item) return 'empty';
    if (!inScope(artistId)) return 'aborted';
    // view 槽只装「已核证 completed、仅视图未应用」的轮；verify 槽一律重新核证。
    let fact = item.phase === 'view' ? item.fact : null;
    if (!fact) {
      try {
        fact = await fetchRound(artistId, item.roundId);
      } catch {
        fact = null;
      }
    }
    if (fact?.status !== 'completed') {
      queueForRetry(artistId, item.roundId, { attempts: item.attempts });
      scheduleHead(artistId);
      return 'failed';
    }
    const outcome = await consumeRound(artistId, item.roundId, { fact, attempts: item.attempts });
    if (outcome === 'skipped') dropRetry(artistId, item.roundId);
    return outcome;
  }

  function scheduleRetry(artistId, item) {
    if (!item) return;
    if (refreshRetryTimers.has(artistId)) clearTimeout(refreshRetryTimers.get(artistId));
    const delay = Math.min(5000 * 2 ** (item.attempts ?? 0), 60000);
    const timer = setTimeout(() => {
      refreshRetryTimers.delete(artistId);
      // 定时器只作为同一 flush 的唤醒：重放后用同一游标走查推进（不另开第二条推进路径）。
      flushChain = flushChain.then(() => flushForArtist(artistId)).catch(() => {});
    }, delay);
    // 后备定时器不得独立吊住进程：真正推进靠生产入口，浏览器里本就是唤醒用的。
    timer.unref?.();
    refreshRetryTimers.set(artistId, timer);
  }

  // 单轮的唯一提交点：核证⇒范围判据⇒视图应用⇒提交（通知／出重试槽）；游标只由批次走查推进。
  // 返回 'consumed'｜'skipped'（本会话已消费该 roundId）｜'failed'（本轮未提交）｜'aborted'（范围已变）。
  // 'failed' 是「立即停止」的信号：其后的轮（含序号更大者）本轮一律不处理。
  async function consumeRound(artistId, roundId, { fact = null, attempts = 0 } = {}) {
    // 入口先查范围再由本会话判重账命中即返回：已消费的轮不再发第二趟核证 GET（§2.6 ①）。
    if (!inScope(artistId)) return 'aborted';
    const seen = consumedRounds.get(artistId);
    if (seen?.has(roundId)) {
      dropRetry(artistId, roundId);
      return 'skipped';
    }
    let completed = fact;
    if (!completed) {
      try {
        completed = await fetchRound(artistId, roundId);
      } catch {
        completed = null;
      }
    }
    if (completed?.status !== 'completed') {
      queueForRetry(artistId, roundId, { attempts });
      scheduleHead(artistId);
      return 'failed';
    }
    // 响应到达后按当时范围复判（R2-B06）：不属于当前选择即不刷新、不写游标、不登记。
    if (!inScope(artistId)) return 'aborted';
    const applied = await applyToViewers();
    if (!inScope(artistId)) return 'aborted';
    if (!applied) {
      // 视图未应用：保留已核证事实等正常入口重试，不写游标、不宣称完成（G122/GM-320）。
      queueForRetry(artistId, roundId, { fact: completed, attempts });
      scheduleHead(artistId);
      return 'failed';
    }
    const nextSeen = seen ?? new Set();
    nextSeen.add(roundId);
    consumedRounds.set(artistId, nextSeen);
    dropRetry(artistId, roundId);
    // 重排事实只取本轮：服务端完成时已唯一算出（runner reorderedBy → similarity_round.reordered）。
    notify?.({ artistId, roundId, reordered: completed.reordered === true, completedSeq: completed.completedSeq });
    return 'consumed';
  }

  // 待办：SSE 完成事件按 roundId 入队一次（只存 roundId、不存 seq；先于 flush 入队）。
  function enqueueCompletion(artistId, roundId) {
    const set = pendingCompletions.get(artistId) ?? new Set();
    set.add(roundId);
    pendingCompletions.set(artistId, set);
  }

  // 按 roundId 逐条核对待办（唯一判重仍是 consumedRounds）：命中即出队、不重复交付；
  // 未命中才走 consumeRound。失败/范围变更即停，待办原样保留给下一次正常入口。
  async function drainPending(artistId) {
    const set = pendingCompletions.get(artistId);
    if (!set) return 'empty';
    for (const roundId of [...set]) {
      if (!inScope(artistId)) return 'aborted';
      if (consumedRounds.get(artistId)?.has(roundId)) {
        set.delete(roundId);
        continue;
      }
      const outcome = await consumeRound(artistId, roundId);
      if (outcome === 'failed' || outcome === 'aborted') return outcome;
      set.delete(roundId);
    }
    if (set.size === 0) pendingCompletions.delete(artistId);
    return 'drained';
  }

  async function flushForArtist(artistId) {
    if (!inScope(artistId)) return;
    // ① 无游标＝基线未建立：本趟不消费待办（事件已按 roundId 留在 pendingCompletions）。
    if (cursorOf(artistId) == null) return;
    // ② 先消费重试槽队首：上一轮的失败点；队首失败即停，后面的轮一律不处理。
    const replayed = await replayHead(artistId);
    if (replayed === 'failed' || replayed === 'aborted') return;
    // ③ 待办清空后再走普通游标路径（§2.6 ①）。待办失败即停：本轮批次不得越过它。
    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;
    // ④ 按游标取升序未读批次：逐轮「核证⇒范围⇒完成动作」；任一轮失败即停。游标只经
    // advanceCursor 按本次走查的连续已解决前缀推进，绝不按 max(旧,新) 越过更小未处理 seq。
    if (cursorOf(artistId) != null) {
      for (;;) {
        if (!inScope(artistId)) return;
        const cursor = cursorOf(artistId);
        let page;
        try {
          page = await fetchSince(artistId, cursor, BATCH_LIMIT);
        } catch {
          return; // 补取读面失败：不猜缺口，下次 flush 从同一游标重试
        }
        const rounds = page?.rounds ?? [];
        if (rounds.length === 0) break;
        const resolved = new Set();
        let stop = null;
        for (const round of rounds) {
          if (!inScope(artistId)) { stop = 'aborted'; break; }
          const outcome = await consumeRound(artistId, round.roundId);
          if (outcome === 'consumed' || outcome === 'skipped') resolved.add(round.roundId);
          if (outcome === 'failed' || outcome === 'aborted') { stop = outcome; break; }
        }
        if (stop !== 'aborted') advanceCursor(artistId, cursor, rounds, resolved);
        if (stop) return;
        if (rounds.length < BATCH_LIMIT) break;
        if (!(cursorOf(artistId) > cursor)) break;
      }
      await drainPending(artistId);
    }
  }

  function handleWaterfallEvent(detail) {
    if (detail?.kind === 'similarity-complete') {
      return flush({ artistId: detail.artistId, roundId: detail.roundId });
    }
    return flushChain;
  }

  // 唯一补取/消费路径（§2.6 第 684 行）：WaterfallPage 挂载、SSE 重连、任一 similarity-complete
  // 事件都只调它，不设第二条推进路径。三个入口共用本函数，故它是公开面而非内部链。
  function flush({ artistId = null, roundId = null } = {}) {
    const ids = artistId != null ? [artistId] : [...selectedArtists?.() ?? []];
    for (const id of ids) {
      // 事件携 roundId：先同步入待办（不在此判是否消费），再走同一 flush 串行链。
      if (id === artistId && roundId != null && inScope(id)) enqueueCompletion(id, roundId);
      flushChain = flushChain.then(() => flushForArtist(id)).catch(() => {});
    }
    return flushChain;
  }

  function handleSelectionChanged() {
    const selected = selectedArtists?.() ?? [];
    const baselines = selected
      .filter((artistId) => cursorOf(artistId) == null)
      .map((artistId) => fetchSince(artistId, null, 1)
        .then(({ nextCompletedSeq }) => {
          writeSimilarityCursor(storage, artistId, nextCompletedSeq);
        })
        .catch(() => {}));
    // 基线写入即触发同一 flush：待办不得等外部再补一次调用（D-01）。
    if (baselines.length > 0) Promise.all(baselines).then(() => flush()).catch(() => {});
    return flush();
  }

  return {
    start() {
      if (started) return flushChain;
      started = true;
      subscribeSelectionChanged?.(handleSelectionChanged);
      // 启动只订约，不代为轮询（seq 683/GM-300：进页不「启动检索」，不代发相似轮请求）；
      // 补取与消费只由 §2.6 第 684 行点名的三条生产入口驱动——SSE 完成事件、真实勾选变化、
      // 以及挂载／重连的 flush（后者只补「已完成未读」轮，不启动任何检索）。
      return flushChain;
    },
    stop() {
      started = false;
      for (const timer of refreshRetryTimers.values()) clearTimeout(timer);
      refreshRetryTimers.clear();
    },
    handleWaterfallEvent,
    // 挂载与重连的入口（§2.6）：只转发到同一 flush，不自建补取路径。
    flush,
    subscribeApplied(cb) {
      appliedSubscribers.add(cb);
      return () => appliedSubscribers.delete(cb);
    },
  };
}
