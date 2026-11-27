import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const target = pathToFileURL('src/web/waterfall/similarity-session.js').href;

const UNITS = {
  U1: [
    [
      `  function handleSelectionChanged() {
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
  }`,
      `  function handleSelectionChanged() {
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
  }`,
    ],
  ],
  U2: [
    [
      `  // 单轮的唯一提交点：核证⇒范围判据⇒视图应用⇒提交（通知／出重试槽）；游标只由批次走查推进。`,
      `  // 单轮的唯一提交点：核证⇒范围判据⇒视图应用⇒提交（游标／通知／出重试槽）。`,
    ],
    [
      `  // 游标推进的唯一函数、一条规则（方案 §2.6 ③ S-02）：按升序未读列表位置判定连续性——
  // 从 c 起逐项前进，只在该项 roundId ∈ 本次走查的已解决集合时把游标推到该项 completedSeq，
  // 遇到未解决项立即停止。待办分支只把轮交给 consumeRound，不在此直接赋值游标。
  function advanceCursor(artistId, c, orderedUnread, resolvedRoundIds) {
    let next = c;
    for (const round of orderedUnread) {
      if (!resolvedRoundIds.has(round.roundId)) break;
      next = round.completedSeq;
    }
    if (next > c) writeSimilarityCursor(storage, artistId, next);
  }`,
      `  // 游标＝该画师「升序未读列表中已连续处理完的最大 completed_seq」（方案 §2.6 ②③）。
  // completed_seq 是服务端全局序、画师只占一段稀疏子集，故「连续」按升序列表位置判定、
  // 不按数字差 1 判定；只在单轮成功提交后推进，绝不按 max(旧,新) 越过未处理的更小 seq。
  function advanceCursor(artistId, completedSeq) {
    writeSimilarityCursor(storage, artistId, completedSeq);
  }`,
    ],
    [
      `    consumedRounds.set(artistId, nextSeen);
    dropRetry(artistId, roundId);`,
      `    consumedRounds.set(artistId, nextSeen);
    advanceCursor(artistId, completed.completedSeq);
    dropRetry(artistId, roundId);`,
    ],
    [
      `      const resolved = new Set();
      let stop = null;
      for (const round of rounds) {
        if (!inScope(artistId)) { stop = 'aborted'; break; }
        const outcome = await consumeRound(artistId, round.roundId);
        if (outcome === 'consumed' || outcome === 'skipped') resolved.add(round.roundId);
        if (outcome === 'failed' || outcome === 'aborted') { stop = outcome; break; }
      }
      if (stop !== 'aborted') advanceCursor(artistId, cursor, rounds, resolved);
      if (stop) return;`,
      `      for (const round of rounds) {
        if (!inScope(artistId)) return;
        const outcome = await consumeRound(artistId, round.roundId);
        if (outcome === 'failed' || outcome === 'aborted') return;
      }`,
    ],
  ],
  U3: [
    [
      `  function scheduleHead(artistId) {
    scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);
  }

`,
      ``,
    ],
    [
      `      queueForRetry(artistId, item.roundId, { attempts: item.attempts });
      scheduleHead(artistId);`,
      `      queueForRetry(artistId, item.roundId, { attempts: item.attempts });
      scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);`,
    ],
    [
      `      queueForRetry(artistId, roundId, { attempts });
      scheduleHead(artistId);`,
      `      queueForRetry(artistId, roundId, { attempts });`,
    ],
    [
      `      queueForRetry(artistId, roundId, { fact: completed, attempts });
      scheduleHead(artistId);`,
      `      queueForRetry(artistId, roundId, { fact: completed, attempts });`,
    ],
    [
      `    if (outcome === 'skipped') dropRetry(artistId, item.roundId);
    return outcome;`,
      `    if (outcome === 'skipped') dropRetry(artistId, item.roundId);
    else if (outcome === 'failed') scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);
    return outcome;`,
    ],
  ],
  U4: [
    [
      `    if (!item) return;
    if (refreshRetryTimers.has(artistId)) clearTimeout(refreshRetryTimers.get(artistId));`,
      `    if (!item) return;
    // 无挂载订阅者：定时器暂停、补跑槽保留，下次 mount 的 flush 先重放（方案 §2.6 ④）。
    if (appliedSubscribers.size === 0) return;
    if (refreshRetryTimers.has(artistId)) clearTimeout(refreshRetryTimers.get(artistId));`,
    ],
  ],
  U7: [
    [
      `    // 响应到达后按当时范围复判（R2-B06）：不属于当前选择即不刷新、不写游标、不登记。
    if (!inScope(artistId)) return 'aborted';
    // 同一会话内该 roundId 的完成动作已提交过（第 684 行）：共享游标上的另一会话写入，
    // 不构成本会话的消费记录，故只查本会话账，不拿游标过滤。
    const seen = consumedRounds.get(artistId);
    if (seen?.has(roundId)) return 'skipped';
    const applied = await applyToViewers();`,
      `    // 响应到达后按当时范围复判（R2-B06）：不属于当前选择即不刷新、不写游标、不登记。
    if (!inScope(artistId)) return 'aborted';
    const applied = await applyToViewers();`,
    ],
  ],
  U8: [
    [
      `    const nextAttempts = existing ? existing.attempts + 1 : attempts;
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
    pendingRefresh.set(artistId, rows);`,
      `    const nextAttempts = (existing?.attempts ?? attempts) + 1;
    if (!existing) {
      rows.push({ roundId, attempts: nextAttempts, phase: fact ? 'view' : 'verify', ...(fact ? { fact } : {}) });
    } else {
      existing.attempts = nextAttempts;
      existing.phase = fact ? 'view' : 'verify';
      if (fact) existing.fact = fact;
      else delete existing.fact;
    }
    pendingRefresh.set(artistId, rows);`,
    ],
  ],
  U5: [
    [
      `      refreshRetryTimers.delete(artistId);
      // 定时器只作为同一 flush 的唤醒：重放后用同一游标走查推进（不另开第二条推进路径）。
      flushChain = flushChain.then(() => flushForArtist(artistId)).catch(() => {});`,
      `      refreshRetryTimers.delete(artistId);
      flushChain = flushChain.then(() => replayHead(artistId)).catch(() => {});`,
    ],
  ],
  U6: [
    [
      `    if (!set) return 'empty';`,
      `    if (!set) return;`,
    ],
    [
      `      if (!inScope(artistId)) return 'aborted';
      if (consumedRounds.get(artistId)?.has(roundId)) {`,
      `      if (!inScope(artistId)) return;
      if (consumedRounds.get(artistId)?.has(roundId)) {`,
    ],
    [
      `      if (outcome === 'failed' || outcome === 'aborted') return outcome;
      set.delete(roundId);`,
      `      if (outcome === 'failed' || outcome === 'aborted') return;
      set.delete(roundId);`,
    ],
    [
      `    if (set.size === 0) pendingCompletions.delete(artistId);
    return 'drained';
  }`,
      `    if (set.size === 0) pendingCompletions.delete(artistId);
  }`,
    ],
    [
      `    // ① 无游标＝基线未建立：本趟不消费待办（事件已按 roundId 留在 pendingCompletions）。
    if (cursorOf(artistId) == null) return;
    // ② 先消费重试槽队首：上一轮的失败点；队首失败即停，后面的轮一律不处理。
    const replayed = await replayHead(artistId);
    if (replayed === 'failed' || replayed === 'aborted') return;
    // ③ 待办清空后再走普通游标路径（§2.6 ①）。待办失败即停：本轮批次不得越过它。
    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;
    // ④ 按游标取升序未读批次：逐轮「核证⇒范围⇒完成动作」；任一轮失败即停。游标只经`,
      `    // ② 先消费重试槽队首：上一轮的失败点；队首失败即停，后面的轮一律不处理。
    const replayed = await replayHead(artistId);
    if (replayed === 'failed' || replayed === 'aborted') return;
    if (cursorOf(artistId) != null) {
    // ④ 按游标取升序未读批次：逐轮「核证⇒范围⇒完成动作」；任一轮失败即停。游标只经`,
    ],
    [
      `      if (!(cursorOf(artistId) > cursor)) break;
    }
  }`,
      `      if (!(cursorOf(artistId) > cursor)) break;
    }
    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;
    }
  }`,
    ],
  ],
  U7: [
    [
      `    // 入口先查范围再由本会话判重账命中即返回：已消费的轮不再发第二趟核证 GET（§2.6 ①）。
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
    const applied = await applyToViewers();`,
      `    // 响应到达后按当时范围复判（R2-B06）：不属于当前选择即不刷新、不写游标、不登记。
    if (!inScope(artistId)) return 'aborted';
    // 同一会话内该 roundId 的完成动作已提交过（第 684 行）：共享游标上的另一会话写入，
    // 不构成本会话的消费记录，故只查本会话账，不拿游标过滤。
    const seen = consumedRounds.get(artistId);
    if (seen?.has(roundId)) return 'skipped';
    const applied = await applyToViewers();`,
    ],
  ],
  U8: [
    [
      `    const nextAttempts = existing ? existing.attempts + 1 : attempts;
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
    pendingRefresh.set(artistId, rows);`,
      `    const nextAttempts = (existing?.attempts ?? attempts) + 1;
    if (!existing) {
      rows.push({ roundId, attempts: nextAttempts, phase: fact ? 'view' : 'verify', ...(fact ? { fact } : {}) });
      pendingRefresh.set(artistId, rows);
      return;
    }
    existing.attempts = nextAttempts;
    existing.phase = fact ? 'view' : 'verify';
    if (fact) existing.fact = fact;
    else delete existing.fact;
    pendingRefresh.set(artistId, rows);`,
    ],
  ],
};

const ORDER = ['U6', 'U2', 'U1', 'U3', 'U4', 'U5', 'U7', 'U8'];
const requested = (process.env.R30_UNIT ?? '').split(',').map((item) => item.trim()).filter(Boolean);
const units = requested.includes('ALL') ? ORDER : ORDER.filter((unit) => requested.includes(unit));

registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (url !== target || units.length === 0) return result;
    let source = String(result.source).replaceAll('\r\n', '\n');
    for (const unit of units) {
      for (const [before, after] of UNITS[unit]) {
        const parts = source.split(before);
        if (parts.length !== 2) {
          throw new Error(`R30 revert ${unit}: pattern count ${parts.length - 1}: ${JSON.stringify(before.slice(0, 80))}`);
        }
        source = parts.join(after);
      }
    }
    return { ...result, source };
  },
});
