// R32 归因测量装置（草稿；定稿另存 revert-r32.mjs）。
// 用法：$env:R32_UNIT='U1'; node artifacts/B05/m5/build/r32-scratch.mjs
//       $env:R32_UNIT='U1'; node --test --import ./artifacts/B05/m5/build/r32-scratch.mjs tests/...
// 每个单元必须命中 1 次；命中次数 != 1 即非零退出，不静默跳过。
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const TARGET = 'src/web/waterfall/similarity-session.js';
const target = pathToFileURL(TARGET).href;
const BASE_PATH = 'artifacts/B05/m5/build/similarity-session.r32-base.js';

const baseSource = readFileSync(BASE_PATH, 'utf8').replaceAll('\r\n', '\n');

const UNITS = {
  U1: [[
    `    const baselines = selected
      .filter((artistId) => cursorOf(artistId) == null)
      .map((artistId) => fetchSince(artistId, null, 1)
        .then(({ nextCompletedSeq }) => {
          writeSimilarityCursor(storage, artistId, nextCompletedSeq);
        })
        .catch(() => {}));
    // 基线写入即触发同一 flush：待办不得等外部再补一次调用（D-01）。
    if (baselines.length > 0) Promise.all(baselines).then(() => flush()).catch(() => {});
    return flush();`,
    `    for (const artistId of selected) {
      if (cursorOf(artistId) == null) {
        fetchSince(artistId, null, 1)
          .then(({ nextCompletedSeq }) => {
            writeSimilarityCursor(storage, artistId, nextCompletedSeq);
          })
          .catch(() => {});
      }
    }
    return flush();`,
  ]],
  U2: [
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
      `      const rounds = page?.rounds ?? [];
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
      if (stop) return;`,
      `      const rounds = page?.rounds ?? [];
      if (rounds.length === 0) break;
      for (const round of rounds) {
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
  U4: [[
    `      refreshRetryTimers.delete(artistId);
      // 定时器只作为同一 flush 的唤醒：重放后用同一游标走查推进（不另开第二条推进路径）。
      flushChain = flushChain.then(() => flushForArtist(artistId)).catch(() => {});`,
    `      refreshRetryTimers.delete(artistId);
      flushChain = flushChain.then(() => replayHead(artistId)).catch(() => {});`,
  ]],
  U5: [
    [
      `    // 入口先查范围再由本会话判重账命中即返回：已消费的轮不再发第二趟核证 GET（§2.6 ①）。
    if (!inScope(artistId)) return 'aborted';
    const seen = consumedRounds.get(artistId);
    if (seen?.has(roundId)) {
      dropRetry(artistId, roundId);
      return 'skipped';
    }
    let completed = fact;`,
      `    let completed = fact;`,
    ],
    [
      `    // 响应到达后按当时范围复判（R2-B06）：不属于当前选择即不刷新、不写游标、不登记。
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
  U6: [
    [
      `    const set = pendingCompletions.get(artistId);
    if (!set) return 'empty';
    for (const roundId of [...set]) {
      if (!inScope(artistId)) return 'aborted';`,
      `    const set = pendingCompletions.get(artistId);
    if (!set) return;
    for (const roundId of [...set]) {
      if (!inScope(artistId)) return;`,
    ],
    [
      `      if (outcome === 'failed' || outcome === 'aborted') return outcome;
      set.delete(roundId);
    }
    if (set.size === 0) pendingCompletions.delete(artistId);
    return 'drained';
  }`,
      `      if (outcome === 'failed' || outcome === 'aborted') return;
      set.delete(roundId);
    }
    if (set.size === 0) pendingCompletions.delete(artistId);
  }`,
    ],
    [
      `    // ③ 待办清空后再走普通游标路径（§2.6 ①）。待办失败即停：本轮批次不得越过它。
    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;`,
      `    // ③ 待办清空后再走普通游标路径（§2.6 ①）。
    await drainPending(artistId);`,
    ],
  ],
  U7: [[
    `    // ① 无游标＝基线未建立：本趟不消费待办（事件已按 roundId 留在 pendingCompletions）。
    if (cursorOf(artistId) == null) return;
    // ② 先消费重试槽队首：上一轮的失败点；队首失败即停，后面的轮一律不处理。
    const replayed = await replayHead(artistId);
    if (replayed === 'failed' || replayed === 'aborted') return;
    // ③ 待办清空后再走普通游标路径（§2.6 ①）。待办失败即停：本轮批次不得越过它。
    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;
    // ④ 按游标取升序未读批次：逐轮「核证⇒范围⇒完成动作」；任一轮失败即停。游标只经
    // advanceCursor 按本次走查的连续已解决前缀推进，绝不按 max(旧,新) 越过更小未处理 seq。
    for (;;) {`,
    `    // ① 先消费重试槽队首：上一轮的失败点；队首失败即停，后面的轮一律不处理。
    const replayed = await replayHead(artistId);
    if (replayed === 'failed' || replayed === 'aborted') return;
    // ② 无游标＝基线未建立：本趟不取批次
    if (cursorOf(artistId) != null) {
    for (;;) {`,
  ], [
    `      if (rounds.length < BATCH_LIMIT) break;
      if (!(cursorOf(artistId) > cursor)) break;
    }
  }`,
    `      if (rounds.length < BATCH_LIMIT) break;
      if (!(cursorOf(artistId) > cursor)) break;
    }
    }
    await drainPending(artistId);
  }`,
  ]],
  U8: [[
    `    if (!existing) {
      rows.push({ roundId, attempts: nextAttempts, phase: fact ? 'view' : 'verify', ...(fact ? { fact } : {}) });
    } else {
      existing.attempts = nextAttempts;
      existing.phase = fact ? 'view' : 'verify';
      if (fact) existing.fact = fact;
      else delete existing.fact;
    }
    rows.sort((left, right) => left.roundId - right.roundId);
    pendingRefresh.set(artistId, rows);`,
    `    if (!existing) {
      rows.push({ roundId, attempts: nextAttempts, phase: fact ? 'view' : 'verify', ...(fact ? { fact } : {}) });
      rows.sort((left, right) => left.roundId - right.roundId);
      pendingRefresh.set(artistId, rows);
      return;
    }
    existing.attempts = nextAttempts;
    existing.phase = fact ? 'view' : 'verify';
    if (fact) existing.fact = fact;
    else delete existing.fact;
    rows.sort((left, right) => left.roundId - right.roundId);
    pendingRefresh.set(artistId, rows);`,
  ]],
  U9: [[
    `  // 单轮的唯一提交点：核证⇒范围判据⇒视图应用⇒提交（通知／出重试槽）；游标只由批次走查推进。`,
    `  // 单轮的唯一提交点：核证⇒范围判据⇒视图应用⇒提交（游标／通知／出重试槽）。`,
  ], [
    `// flush 先按 roundId 逐条核对待办，待办清空后再走升序批次——游标未建立时待办原样保留、不提前消费。`,
    `// flush 先走升序批次，再按 roundId 逐条核对待办——游标未建立时待办原样保留、不提前消费。`,
  ]],
  U10: [[
    `    }
    rows.sort((left, right) => left.roundId - right.roundId);
    pendingRefresh.set(artistId, rows);`,
    `    }
    pendingRefresh.set(artistId, rows);`,
  ]],
  V1: [[
    `    // ① 无游标＝基线未建立：本趟不消费待办（事件已按 roundId 留在 pendingCompletions）。
    if (cursorOf(artistId) == null) return;
    // ② 先消费重试槽队首`,
    `    // ② 先消费重试槽队首`,
  ]],
  V2: [
    [
      `    // ③ 待办清空后再走普通游标路径（§2.6 ①）。待办失败即停：本轮批次不得越过它。
    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;
    // ④ 按游标取升序未读批次`,
      `    // ④ 按游标取升序未读批次`,
    ],
    [
      `      if (rounds.length < BATCH_LIMIT) break;
      if (!(cursorOf(artistId) > cursor)) break;
    }
  }`,
      `      if (rounds.length < BATCH_LIMIT) break;
      if (!(cursorOf(artistId) > cursor)) break;
    }
    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;
  }`,
    ],
  ],
  V3a: [[
    `    if (!set) return 'empty';`,
    `    if (!set) return;`,
  ]],
  V3b: [[
    `    if (set.size === 0) pendingCompletions.delete(artistId);
    return 'drained';`,
    `    if (set.size === 0) pendingCompletions.delete(artistId);`,
  ]],
  V3c: [
    [
      `      if (!inScope(artistId)) return 'aborted';
      if (consumedRounds.get(artistId)?.has(roundId)) {`,
      `      if (!inScope(artistId)) return;
      if (consumedRounds.get(artistId)?.has(roundId)) {`,
    ],
    [
      `      if (outcome === 'failed' || outcome === 'aborted') return outcome;`,
      `      if (outcome === 'failed' || outcome === 'aborted') return;`,
    ],
    [
      `    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;`,
      `    await drainPending(artistId);`,
    ],
  ],
  V4: [[
    `    if (outcome === 'skipped') dropRetry(artistId, item.roundId);
    return outcome;`,
    `    if (outcome === 'skipped') dropRetry(artistId, item.roundId);
    else if (outcome === 'failed') scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);
    return outcome;`,
  ]],
  V5a: [
    [
      `    // 入口先查范围再由本会话判重账命中即返回：已消费的轮不再发第二趟核证 GET（§2.6 ①）。
    if (!inScope(artistId)) return 'aborted';
    const seen = consumedRounds.get(artistId);
    if (seen?.has(roundId)) {
      dropRetry(artistId, roundId);
      return 'skipped';
    }
    let completed = fact;`,
      `    if (!inScope(artistId)) return 'aborted';
    let completed = fact;`,
    ],
    [
      `    // 响应到达后按当时范围复判（R2-B06）：不属于当前选择即不刷新、不写游标、不登记。
    if (!inScope(artistId)) return 'aborted';
    const applied = await applyToViewers();`,
      `    // 响应到达后按当时范围复判（R2-B06）：不属于当前选择即不刷新、不写游标、不登记。
    if (!inScope(artistId)) return 'aborted';
    const seen = consumedRounds.get(artistId);
    if (seen?.has(roundId)) return 'skipped';
    const applied = await applyToViewers();`,
    ],
  ],
  V5b: [[
    `    // 入口先查范围再由本会话判重账命中即返回：已消费的轮不再发第二趟核证 GET（§2.6 ①）。
    if (!inScope(artistId)) return 'aborted';
    const seen = consumedRounds.get(artistId);`,
    `    const seen = consumedRounds.get(artistId);`,
  ]],
  W1: [[
    `    if (!existing) {
      rows.push({ roundId, attempts: nextAttempts, phase: fact ? 'view' : 'verify', ...(fact ? { fact } : {}) });
    } else {
      existing.attempts = nextAttempts;
      existing.phase = fact ? 'view' : 'verify';
      if (fact) existing.fact = fact;
      else delete existing.fact;
    }
    rows.sort((left, right) => left.roundId - right.roundId);
    pendingRefresh.set(artistId, rows);`,
    `    if (!existing) {
      rows.push({ roundId, attempts: nextAttempts, phase: fact ? 'view' : 'verify', ...(fact ? { fact } : {}) });
      rows.sort((left, right) => left.roundId - right.roundId);
      pendingRefresh.set(artistId, rows);
      return;
    }
    existing.attempts = nextAttempts;
    existing.phase = fact ? 'view' : 'verify';
    if (fact) existing.fact = fact;
    else delete existing.fact;`,
  ]],
  H15: [[
    `    for (const roundId of [...set]) {
      if (!inScope(artistId)) return 'aborted';`,
    `    for (const roundId of [...set]) {
      if (!inScope(artistId)) return;`,
  ]],
  H16: [[
    `      if (outcome === 'failed' || outcome === 'aborted') return outcome;`,
    `      if (outcome === 'failed' || outcome === 'aborted') return;`,
  ]],
  H20b: [[
    `      if (stop !== 'aborted') advanceCursor(artistId, cursor, rounds, resolved);`,
    `      advanceCursor(artistId, cursor, rounds, resolved);`,
  ]],
  H17: [[
    `    const pending = await drainPending(artistId);
    if (pending === 'failed' || pending === 'aborted') return;`,
    `    await drainPending(artistId);`,
  ]],
  S1: [[
    `      queueForRetry(artistId, roundId, { attempts });
      scheduleHead(artistId);
      return 'failed';`,
    `      queueForRetry(artistId, roundId, { attempts });
      return 'failed';`,
  ]],
  S2: [[
    `      queueForRetry(artistId, roundId, { fact: completed, attempts });
      scheduleHead(artistId);
      return 'failed';`,
    `      queueForRetry(artistId, roundId, { fact: completed, attempts });
      return 'failed';`,
  ]],
  S3: [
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
      `      queueForRetry(artistId, roundId, { attempts });
      scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);`,
    ],
    [
      `      queueForRetry(artistId, roundId, { fact: completed, attempts });
      scheduleHead(artistId);`,
      `      queueForRetry(artistId, roundId, { fact: completed, attempts });
      scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);`,
    ],
  ],
  S4: [[
    `    // 入口先查范围再由本会话判重账命中即返回：已消费的轮不再发第二趟核证 GET（§2.6 ①）。
    if (!inScope(artistId)) return 'aborted';
    const seen = consumedRounds.get(artistId);
    if (seen?.has(roundId)) {
      dropRetry(artistId, roundId);
      return 'skipped';
    }
    let completed = fact;`,
    `    if (!inScope(artistId)) return 'aborted';
    let completed = fact;`,
  ]],
  S5: [[
    `    if (!inScope(artistId)) return 'aborted';
    const applied = await applyToViewers();`,
    `    if (!inScope(artistId)) return 'aborted';
    const seen = consumedRounds.get(artistId);
    if (seen?.has(roundId)) return 'skipped';
    const applied = await applyToViewers();`,
  ]],
};

const ORDER = ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'U10',
  'V1', 'V2', 'V3a', 'V3b', 'V3c', 'V4', 'V5a', 'V5b', 'W1', 'H15', 'H16', 'H17', 'H20b',
  'S1', 'S2', 'S3', 'S4', 'S5'];
const requested = (process.env.R32_UNIT ?? '').split(',').map((s) => s.trim()).filter(Boolean);

if (requested.length === 0) {
  console.error('R32_UNIT is required; allowed: ' + ORDER.join(', ') + ', ALL, CHECK, NONE');
  process.exit(2);
}
const unknown = requested.filter((u) => u !== 'ALL' && u !== 'CHECK' && u !== 'NONE' && !UNITS[u]);
if (unknown.length > 0) {
  console.error('unknown R32 unit: ' + unknown.join(', '));
  process.exit(2);
}

function build() {
  if (requested.includes('NONE')) return { source: baseSource, applied: 0 };
  if (requested.includes('ALL')) {
    return { source: readFileSync('artifacts/B05/m5/build/similarity-session.fixed.js', 'utf8'), applied: 0 };
  }
  let source = baseSource;
  let applied = 0;
  for (const unit of ORDER.filter((u) => requested.includes(u))) {
    for (const [before, after] of UNITS[unit]) {
      const parts = source.split(before);
      if (parts.length !== 2) {
        console.error(`R32 revert ${unit}: expected 1 occurrence, found ${parts.length - 1}`);
        process.exit(1);
      }
      source = parts.join(after);
      applied += 1;
    }
  }
  return { source, applied };
}

if (requested.includes('CHECK')) {
  for (const unit of ORDER) {
    for (const [i, [before]] of UNITS[unit].entries()) {
      const count = baseSource.split(before).length - 1;
      console.log(`${unit}[${i}] count=${count}`);
      if (count !== 1) process.exit(1);
    }
  }
  console.log('CHECK_OK');
  process.exit(0);
}

const { source, applied } = build();
if (!requested.includes('ALL')) console.error(`R32_UNIT=${requested.join(',')} R32_EDITS=${applied}`);

registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (url !== target) return result;
    return { ...result, source };
  },
});

const isMain = process.argv[1]
  && pathToFileURL(fileURLToPath(new URL(import.meta.url))).href === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const probe = readFileSync('artifacts/B05/m5/build/probe-r30-r12edges.mjs', 'utf8')
    .replaceAll('./src/', pathToFileURL('src/').href);
  await import('data:text/javascript;base64,' + Buffer.from(probe).toString('base64'));
}
