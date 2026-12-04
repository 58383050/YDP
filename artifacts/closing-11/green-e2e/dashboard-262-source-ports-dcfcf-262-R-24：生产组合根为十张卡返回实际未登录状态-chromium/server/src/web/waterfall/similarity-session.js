// B05 M5 前端会话（方案 §2.6）：完成事实的一次性消费与视图刷新分离的唯一编排。
// SSE 仍是 shell/panel-stream.js 的唯一 EventSource；本文件只消费 main.js 转发的事件。
// 单一消费契约（R2-B06）：① 响应到达后按**当前范围**判定，跨画师切换即不消费、不写游标、
// 不提交视图回调；② 核证通过且范围仍真即先交付通知（离页也执行），视图应用只决定「已挂载页
// 是否回顶」，未应用不重核证、不重复通知，只留 view 槽等重放；③ 视图只收到「整轮完成」信号（无参回调）并一律回顶（GM-319），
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
// 无游标且入口不携轮次（mount／重连／选择变更）时，flush 先取基线再处理待办与批次；
// 携轮次的实时入口直接按待办核证，不被「无游标」短路。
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
  const pendingRefresh = new Map(); // artistId -> [{ roundId, attempts, phase }]（按 roundId 升序）
  const refreshRetryTimers = new Map(); // artistId -> timer
  const consumedRounds = new Map(); // artistId -> Set<roundId>（本会话唯一判重账）
  const pendingCompletions = new Map(); // artistId -> Set<roundId>（SSE 完成事件待办；只存 roundId）
  const flushChains = new Map(); // artistId -> Promise（同一画师串行；画师之间互不等待）
  let appliedSubscribers = new Set();
  let started = false;

  function cursorOf(artistId) {
    return readSimilarityCursor(storage, artistId);
  }

  // 视图应用的唯一出口：逐个订阅者按真实 Promise 结果续跑，任一失败即整体未应用。
  // 订阅者一律无参调用：完成事实只作「该回顶了」的信号，重排旗标不进视图侧（GM-319/320）。
  // 三种结果必须分开：'unmounted'＝无视图在消费（不是失败：只留 view 槽、不排定时器）；
  // 'failed'＝视图真失败；'applied'＝全部成功。把「没人接」当成「失败」会让离页时白排一条
  // 永远没人接的重试链（:692④）。
  async function applyToViewers() {
    if (appliedSubscribers.size === 0) return 'unmounted';
    for (const cb of appliedSubscribers) {
      let ok = false;
      try {
        ok = (await cb()) === true;
      } catch {
        ok = false;
      }
      if (!ok) return 'failed';
    }
    return 'applied';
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

  // 失败轮的唯一去处：核证未过→verify 槽（下次重试重新核证）；已核证只差视图→view 槽（不重取）。
  // 槽只存 roundId／attempts／phase：完成事实在入槽前已交付通知与批次，槽不重复保存。
  // 同画师可积压多槽（离页期间多轮完成），回挂按 roundId 升序重放（:689／:692④）。
  function queueForRetry(artistId, roundId, { phase = 'verify', attempts = 0 } = {}) {
    const rows = pendingRefresh.get(artistId) ?? [];
    const existing = rows.find((item) => item.roundId === roundId);
    const nextAttempts = existing ? existing.attempts + 1 : attempts;
    if (existing) {
      existing.attempts = nextAttempts;
      existing.phase = phase;
    } else {
      rows.push({ roundId, attempts: nextAttempts, phase });
      rows.sort((a, b) => a.roundId - b.roundId);
    }
    pendingRefresh.set(artistId, rows);
  }

  // phase 缺省＝该轮全部槽；判重命中只出 verify 槽，view 槽留给 drainRefresh 重放后自行出槽。
  function dropRetry(artistId, roundId, phase = null) {
    const rows = pendingRefresh.get(artistId);
    if (!rows) return;
    pendingRefresh.set(
      artistId,
      rows.filter((item) => item.roundId !== roundId || (phase != null && item.phase !== phase)),
    );
  }

  function headOf(artistId) {
    return (pendingRefresh.get(artistId) ?? [])[0];
  }

  function scheduleHead(artistId) {
    scheduleRetry(artistId, headOf(artistId));
  }

  // 重放待重放列表（:692④ 的 replayPending）：按 roundId 升序推进，队首失败／离范围即停。
  // view 槽只差视图：该轮已进 consumedRounds，绝不能再回 consumeRound（会立刻被 'skipped' 短路，
  // 视图永远不应用），只重跑视图应用；成功即出槽并继续下一槽——离页期间可能积压多轮。
  // verify 槽本次只核证一次：核证成功但视图失败时该槽转成 view 留在队首，继续循环等于无退避
  // 重试，故只要它还在队首就停；被消费掉才继续推进下一槽。
  async function drainRefresh(artistId) {
    for (;;) {
      const item = headOf(artistId);
      if (!item) return 'empty';
      if (!inScope(artistId)) return 'aborted';
      if (item.phase === 'view') {
        const applied = await applyToViewers();
        if (applied === 'applied') {
          dropRetry(artistId, item.roundId);
          continue;
        }
        // 视图槽暂时无人接：停止本轮槽重放（槽留待回挂），调用方不据此停止批次走查。
        if (applied === 'unmounted') return 'paused';
        queueForRetry(artistId, item.roundId, { phase: 'view', attempts: item.attempts });
        scheduleHead(artistId);
        return 'failed';
      }
      let fact = null;
      try {
        fact = await fetchRound(artistId, item.roundId);
      } catch {
        fact = null;
      }
      if (fact?.status !== 'completed') {
        queueForRetry(artistId, item.roundId, { attempts: item.attempts });
        scheduleHead(artistId);
        return 'failed';
      }
      const outcome = await consumeRound(artistId, item.roundId, { fact, attempts: item.attempts });
      if (outcome !== 'consumed' && outcome !== 'skipped') return outcome;
      if (headOf(artistId)?.roundId === item.roundId) return outcome;
    }
  }

  function scheduleRetry(artistId, item) {
    if (!item) return;
    // 无挂载订阅者不排定时器（:692④）：槽留在列表里，回挂由 mount 的 flush 重放。
    if (appliedSubscribers.size === 0) return;
    if (refreshRetryTimers.has(artistId)) clearTimeout(refreshRetryTimers.get(artistId));
    const delay = Math.min(5000 * 2 ** (item.attempts ?? 0), 60000);
    const timer = setTimeout(() => {
      refreshRetryTimers.delete(artistId);
      // 定时器只作为该画师同一串行链的唤醒：重放后用同一游标走查推进（不另开第二条推进路径）。
      // 唤醒在链上执行时订阅者可能已注销，故按「需有人值守」入链，执行时再判一次。
      enqueueFlush(artistId, { baseline: false, requireViewer: true });
    }, delay);
    // 后备定时器不得独立吊住进程：真正推进靠生产入口，浏览器里本就是唤醒用的。
    timer.unref?.();
    refreshRetryTimers.set(artistId, timer);
  }

  // 单轮的唯一提交点：核证⇒范围判据⇒提交（通知／出重试槽）⇒视图应用；游标只由批次走查推进。
  // 通知先于视图（:689）：核证通过即交付完成事实，离页也执行；视图应用只是「已挂载页回顶」。
  // 返回 'consumed'｜'skipped'｜'failed'（核证未过）｜'aborted'（范围已变）。
  // 视图未应用不再回 'failed' 也不阻断批次：该轮已交付，只登记 view 槽等重放，上层不得重核证，
  // 更不得因离页停止游标走查（N-01）。只有 'failed'／'aborted' 是「立即停止」的信号。
  async function consumeRound(artistId, roundId, { fact = null, attempts = 0 } = {}) {
    // 入口先查范围再由本会话判重账命中即返回：已消费的轮不再发第二趟核证 GET（§2.6 ①）。
    if (!inScope(artistId)) return 'aborted';
    const seen = consumedRounds.get(artistId);
    if (seen?.has(roundId)) {
      dropRetry(artistId, roundId, 'verify');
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
    if (completed?.status !== 'completed' || completed.roundId !== roundId) {
      queueForRetry(artistId, roundId, { attempts });
      scheduleHead(artistId);
      return 'failed';
    }
    // 响应到达后按当时范围复判（R2-B06）：不属于当前选择即不刷新、不写游标、不登记。
    if (!inScope(artistId)) return 'aborted';
    const nextSeen = seen ?? new Set();
    nextSeen.add(roundId);
    consumedRounds.set(artistId, nextSeen);
    dropRetry(artistId, roundId);
    // 重排事实只取本轮：服务端完成时已唯一算出（runner reorderedBy → similarity_round.reordered）。
    notify?.({ artistId, roundId, reordered: completed.reordered === true, completedSeq: completed.completedSeq });
    const applied = await applyToViewers();
    // 视图真失败才排重试；无订阅者只留 view 槽、不排定时器（:692④），等下次 mount 的 flush 重放。
    if (applied === 'failed') {
      queueForRetry(artistId, roundId, { phase: 'view', attempts });
      scheduleHead(artistId);
    } else if (applied === 'unmounted') {
      // 离页不是失败：完成事实已交付，只留 view 槽待回挂重放；本轮已消费，批次照常前进。
      queueForRetry(artistId, roundId, { phase: 'view', attempts });
    }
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
  // 离页（视图未挂载）不阻断后续待办，也不阻断批次走查：事实已交付即出队。
  async function drainPending(artistId) {
    const set = pendingCompletions.get(artistId);
    if (!set) return;
    for (const roundId of [...set]) {
      if (!inScope(artistId)) return;
      if (consumedRounds.get(artistId)?.has(roundId)) {
        set.delete(roundId);
        continue;
      }
      const outcome = await consumeRound(artistId, roundId);
      if (outcome === 'failed' || outcome === 'aborted') return outcome;
      set.delete(roundId);
    }
    if (set.size === 0) pendingCompletions.delete(artistId);
  }

  // 基线＝该画师当前最大 completedSeq，只登记历史高水位、不消费待办（§2.6 ①）。
  // 三个「不携轮次」的入口（mount／重连／选择变更）都经这里取基线；失败则游标保持未建立，
  // 下一次入口再取。同一画师的 flush 串行，故并发入口不会重复读水位。
  async function ensureBaseline(artistId) {
    if (cursorOf(artistId) != null) return;
    try {
      const page = await fetchSince(artistId, null, 1);
      writeSimilarityCursor(storage, artistId, page.nextCompletedSeq);
    } catch {
      // 基线读面失败（含缺 nextCompletedSeq）：不猜水位，下一次入口重试。
    }
  }

  async function flushForArtist(artistId, { baseline = true, requireViewer = false } = {}) {
    if (!inScope(artistId)) return;
    // 定时唤醒不产生新的完成事实，只为重放：无订阅者时留槽不核证（:692④）。
    if (requireViewer && appliedSubscribers.size === 0) return;
    // ① 无游标：只有不携轮次的入口建基线；实时事件携 roundId，直接按待办核证（:692 ①）。
    if (baseline) await ensureBaseline(artistId);
    // ② 先重放待重放列表（:692④）：上一轮的失败点；队首失败即停，后面的槽一律不处理。
    const replayed = await drainRefresh(artistId);
    if (replayed === 'failed' || replayed === 'aborted') return;
    // ③ 待办清空后再走普通游标路径（§2.6 ①）。待办失败即停：本轮批次不得越过它。
    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;
    // ④ 游标仍未建立（基线未回或失败）：不取批次。视图未挂载不是停止条件（N-01）：
    //    事实已交付、槽留待回挂，批次与游标照常推进。
    if (cursorOf(artistId) == null) return;
    // ⑤ 按游标取升序未读批次：逐轮「核证⇒范围⇒完成动作」；任一轮失败即停。游标只经
    // advanceCursor 按本次走查的连续已解决前缀推进，绝不按 max(旧,新) 越过更小未处理 seq。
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
  }

  function handleWaterfallEvent(detail) {
    if (detail?.kind === 'similarity-complete') {
      return flush({ artistId: detail.artistId, roundId: detail.roundId });
    }
    return detail?.artistId != null && flushChains.has(detail.artistId)
      ? flushChains.get(detail.artistId)
      : Promise.resolve();
  }

  // 唯一补取/消费路径（§2.6 第 684 行）：WaterfallPage 挂载、SSE 重连、任一 similarity-complete
  // 事件都只调它，不设第二条推进路径。三个入口共用本函数，故它是公开面而非内部链。
  function flush({ artistId = null, roundId = null } = {}) {
    const ids = artistId != null ? [artistId] : [...selectedArtists?.() ?? []];
    const work = [];
    for (const id of ids) {
      // 事件携 roundId：先同步入待办（不在此判是否消费），再走同一 flush 串行链。
      if (id === artistId && roundId != null && inScope(id)) enqueueCompletion(id, roundId);
      work.push(enqueueFlush(id, { baseline: roundId == null }));
    }
    return Promise.all(work);
  }

  // 同一画师一条串行链（同一轮的多次入口不得并发消费）；画师之间独立，
  // 一个画师的基线挂起不拖住另一个画师（:692「不是一个画师等另一个画师」）。
  function enqueueFlush(artistId, options) {
    const previous = flushChains.get(artistId) ?? Promise.resolve();
    const next = previous.then(() => flushForArtist(artistId, options)).catch(() => {});
    flushChains.set(artistId, next);
    // 链尾结算且无后继时释放登记，不为每个画师永久留一条已完成的 Promise。
    next.then(() => {
      if (flushChains.get(artistId) === next) flushChains.delete(artistId);
    });
    return next;
  }

  // 选择变更只是生产入口之一：基线由同一 flushForArtist 建立，这里不再自己取数／写游标。
  function handleSelectionChanged() {
    return flush();
  }

  return {
    start() {
      if (started) return Promise.resolve();
      started = true;
      subscribeSelectionChanged?.(handleSelectionChanged);
      // 启动只订约，不代为轮询（seq 683/GM-300：进页不「启动检索」，不代发相似轮请求）；
      // 补取与消费只由 §2.6 第 684 行点名的三条生产入口驱动——SSE 完成事件、真实勾选变化、
      // 以及挂载／重连的 flush（后者只补「已完成未读」轮，不启动任何检索）。
      return Promise.resolve();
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
      return () => {
        appliedSubscribers.delete(cb);
        if (appliedSubscribers.size > 0) return;
        // 最后一位订阅者离开：定时器失去值守对象，清掉本会话全部画师的定时器（槽保留待回挂）。
        for (const timer of refreshRetryTimers.values()) clearTimeout(timer);
        refreshRetryTimers.clear();
      };
    },
  };
}
