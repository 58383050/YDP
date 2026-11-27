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
// 一次性消费的唯一闸门就是这个**持久**游标（第 684 行）：会话不另存游标副本、不另设去重表——
// 同一持久存储上的两个会话共享同一水位，谁先提交，另一个按事件身份进入的那一轮也会被它挡下。
import { readSimilarityCursor, writeSimilarityCursor, isInScope } from '../../../../../src/web/waterfall/similarity-model.js';
import { fetchSimilarityRound, fetchCompletedRoundsSince } from '../../../../../src/web/waterfall/similarity-api.js';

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
  let flushChain = Promise.resolve();
  let appliedSubscribers = new Set();
  let started = false;

  const cache = new Map();
  function cursorOf(artistId) {
    if (!cache.has(artistId)) cache.set(artistId, readSimilarityCursor(storage, artistId));
    return cache.get(artistId);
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

  // 游标＝该画师「升序未读列表中已连续处理完的最大 completed_seq」（方案 §2.6 ②③）。
  // completed_seq 是服务端全局序、画师只占一段稀疏子集，故「连续」按升序列表位置判定、
  // 不按数字差 1 判定；只在单轮成功提交后推进，绝不按 max(旧,新) 越过未处理的更小 seq。
  function advanceCursor(artistId, completedSeq) {
    writeSimilarityCursor(storage, artistId, completedSeq);
  }

  // 失败轮的唯一去处：核证未过→verify 槽（下次重试重新核证）；已核证只差视图→view 槽（带事实，不重取）。
  function queueForRetry(artistId, roundId, { fact = null, attempts = 0 } = {}) {
    const rows = pendingRefresh.get(artistId) ?? [];
    const existing = rows.find((item) => item.roundId === roundId);
    const nextAttempts = (existing?.attempts ?? attempts) + 1;
    if (!existing) {
      rows.push({ roundId, attempts: nextAttempts, phase: fact ? 'view' : 'verify', ...(fact ? { fact } : {}) });
      pendingRefresh.set(artistId, rows);
      return;
    }
    existing.attempts = nextAttempts;
    existing.phase = fact ? 'view' : 'verify';
    if (fact) existing.fact = fact;
    else delete existing.fact;
  }

  function dropRetry(artistId, roundId) {
    const rows = pendingRefresh.get(artistId);
    if (!rows) return;
    pendingRefresh.set(artistId, rows.filter((item) => item.roundId !== roundId));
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
      scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);
      return 'failed';
    }
    const outcome = await consumeRound(artistId, item.roundId, { fact, attempts: item.attempts });
    if (outcome === 'skipped') dropRetry(artistId, item.roundId);
    else if (outcome === 'failed') scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);
    return outcome;
  }

  function scheduleRetry(artistId, item) {
    if (!item) return;
    if (refreshRetryTimers.has(artistId)) clearTimeout(refreshRetryTimers.get(artistId));
    const delay = Math.min(5000 * 2 ** (item.attempts ?? 0), 60000);
    const timer = setTimeout(() => {
      refreshRetryTimers.delete(artistId);
      flushChain = flushChain.then(() => replayHead(artistId)).catch(() => {});
    }, delay);
    // 后备定时器不得独立吊住进程：真正推进靠生产入口，浏览器里本就是唤醒用的。
    timer.unref?.();
    refreshRetryTimers.set(artistId, timer);
  }

  // 单轮的唯一提交点：核证⇒范围判据⇒视图应用⇒提交（游标／通知／出重试槽）。
  // 返回 'consumed'｜'skipped'（该轮已 ≤ 持久游标，完成动作早已提交）｜'failed'（本轮未提交）｜
  // 'aborted'（范围已变）。
  // 'failed' 是「立即停止」的信号：其后的轮（含序号更大者）本轮一律不处理。
  async function consumeRound(artistId, roundId, { fact = null, attempts = 0 } = {}) {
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
      return 'failed';
    }
    // 响应到达后按当时范围复判（R2-B06）：不属于当前选择即不刷新、不写游标、不登记。
    if (!inScope(artistId)) return 'aborted';
    // 该轮 completedSeq 已 ≤ 持久游标 ⇒ 完成动作早已提交过（本会话或同一持久存储上的另一会话），
    // 任何后续事件/重连都不再包含它（第 684 行）。这是「按事件身份进入」的唯一去处：
    // 批次路径的轮一律取自 `completedSeq > 游标`，不会走到这里。
    const cursor = cursorOf(artistId);
    if (cursor != null && completed.completedSeq <= cursor) return 'skipped';
    const applied = await applyToViewers();
    if (!inScope(artistId)) return 'aborted';
    if (!applied) {
      // 视图未应用：保留已核证事实等正常入口重试，不写游标、不宣称完成（G122/GM-320）。
      queueForRetry(artistId, roundId, { fact: completed, attempts });
      return 'failed';
    }
    advanceCursor(artistId, completed.completedSeq);
    dropRetry(artistId, roundId);
    // 重排事实只取本轮：服务端完成时已唯一算出（runner reorderedBy → similarity_round.reordered）。
    notify?.({ artistId, roundId, reordered: completed.reordered === true, completedSeq: completed.completedSeq });
    return 'consumed';
  }

  async function flushForArtist(artistId, hintRoundId = null) {
    if (!inScope(artistId)) return;
    // ① 先消费重试槽队首：上一轮的失败点；队首失败即停，后面的轮一律不处理。
    const replayed = await replayHead(artistId);
    if (replayed === 'failed' || replayed === 'aborted') return;
    // ② 按游标取升序未读批次：逐轮「核证⇒范围⇒完成动作」，每轮成功才推进到该轮 completedSeq；
    // 任一轮失败或未提交即停，游标停在最后一个成功的 seq，下次 flush 从同一游标重试。
    // ③ 整批成功且游标推进才继续下一批（同一趟 flush 内推进到无未读轮为止）。取数面按 LIMIT 取
    // `completedSeq > 游标` 的升序未读行（repository.listCompletedRoundsAfter），其 nextCompletedSeq
    // 即本批末行 completedSeq，故「取满一批且整批提交成功」即原文「nextCompletedSeq > 批前游标」；
    // 不再另写一条同义判定（第 4 条）。未取满一批＝已到该画师未读列表末尾；游标没推进＝本批无新提交，
    // 再取只会得到同一批 —— 这两条是循环自身的终止条件，不是对上游不变量的复检。
    let sawRounds = false;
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
      sawRounds = true;
      for (const round of rounds) {
        if (!inScope(artistId)) return;
        const outcome = await consumeRound(artistId, round.roundId);
        if (outcome === 'failed' || outcome === 'aborted') return;
      }
      if (rounds.length < BATCH_LIMIT) break;
      if (!(cursorOf(artistId) > cursor)) break;
    }
    // ④ SSE 事件只作触发：其轮不在批次里时，仅当批次为空（该画师无升序未读轮）才按事件身份核证；
    // 批次非空而未含该轮 ⇒ 该轮已被游标越过，必须丢弃，不得重放。
    if (hintRoundId != null && !sawRounds) await consumeRound(artistId, hintRoundId);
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
      const hint = id === artistId ? roundId : null;
      flushChain = flushChain.then(() => flushForArtist(id, hint)).catch(() => {});
    }
    return flushChain;
  }

  function handleSelectionChanged() {
    const selected = selectedArtists?.() ?? [];
    for (const artistId of selected) {
      if (cursorOf(artistId) == null) {
        fetchSince(artistId, null, 1)
          .then(({ nextCompletedSeq }) => {
            writeSimilarityCursor(storage, artistId, nextCompletedSeq);
          })
          .catch(() => {});
      }
    }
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
