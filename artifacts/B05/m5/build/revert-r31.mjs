// R31 还原装置：把 r30 候选字节（similarity-session.r30-candidate.js）按改动点回退，再跑 r12 探针/用例。
// 用法（第三方可直接复跑）：
//   $env:R31_UNIT='U2'; node artifacts/B05/m5/build/revert-r31.mjs
//   $env:R31_UNIT='Q1,Q2'; node artifacts/B05/m5/build/revert-r31.mjs
//   $env:R31_UNIT='ALL'; node artifacts/B05/m5/build/revert-r31.mjs
//   $env:R31_UNIT='U6'; node --test --import ./artifacts/B05/m5/build/revert-r31.mjs tests/unit/waterfall/1041-verify-retry.test.js
// 单元清单：
//   U1/U2/U3/U5/U7 = r29 保留改动（对照 fixed.js 的红证，r22 已判）
//   U4 = r30 删除的订阅者门控（回退＝重新加入）
//   U6 = r30 的 flush 包裹＋批次尾 drain（回退＝恢复 r22 形状）
//   Q1 = r30 的 queueForRetry 早退结构；Q2 = r30 删除的 rows.sort（回退＝重新排序）
//   U8 = r29 的首次失败 attempts 不递增（回退＝fixed.js 叠加语义）
//   ALL = 整文件回退 fixed.js（r12 红态），不需要逐段匹配。
// 每个改动点必须先在本文件登记 before/after；命中次数不是 1 即非零退出，不静默跳过。
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const target = pathToFileURL('src/web/waterfall/similarity-session.js').href;
const BASE_PATH = 'artifacts/B05/m5/build/similarity-session.r30-candidate.js';
const BASE_SHA = '4eb764c74c880981dc867c9cb9962aaac26ea4124feb0db45518913f20b1cc1a';

const baseSource = readFileSync(BASE_PATH, 'utf8').replaceAll('\r\n', '\n');
const actualSha = createHash('sha256').update(baseSource).digest('hex');
if (actualSha !== BASE_SHA) {
  console.error(`R31 base mismatch: ${BASE_PATH} sha256=${actualSha}`);
  process.exit(3);
}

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
      `        const resolved = new Set();
        let stop = null;
        for (const round of rounds) {
          if (!inScope(artistId)) { stop = 'aborted'; break; }
          const outcome = await consumeRound(artistId, round.roundId);
          if (outcome === 'consumed' || outcome === 'skipped') resolved.add(round.roundId);
          if (outcome === 'failed' || outcome === 'aborted') { stop = outcome; break; }
        }
        if (stop !== 'aborted') advanceCursor(artistId, cursor, rounds, resolved);
        if (stop) return;`,
      `        for (const round of rounds) {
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
      `    if (cursorOf(artistId) != null) {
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
  }`,
      `    for (;;) {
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
    let completed = fact;`,
      `    // 入口先查范围：不属于当前选择即不消费。
    if (!inScope(artistId)) return 'aborted';
    let completed = fact;`,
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
  Q1: [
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
      `    const nextAttempts = existing ? existing.attempts + 1 : attempts;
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
  Q2: [
    [
      `      else delete existing.fact;
    }
    pendingRefresh.set(artistId, rows);`,
      `      else delete existing.fact;
    }
    rows.sort((left, right) => left.roundId - right.roundId);
    pendingRefresh.set(artistId, rows);`,
    ],
  ],
  U8: [
    [
      `    const nextAttempts = existing ? existing.attempts + 1 : attempts;`,
      `    const nextAttempts = (existing?.attempts ?? attempts) + 1;`,
    ],
  ],
};

const ORDER = ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'Q1', 'Q2', 'U8'];
const requested = (process.env.R31_UNIT ?? '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

if (requested.length === 0) {
  console.error('R31_UNIT is required; allowed: ' + ORDER.join(', ') + ', ALL');
  process.exit(2);
}

const unknown = requested.filter((unit) => unit !== 'ALL' && !UNITS[unit]);
if (unknown.length > 0) {
  console.error('unknown R31 unit: ' + unknown.join(', '));
  process.exit(2);
}

const allFixed = requested.includes('ALL');
const units = allFixed ? [] : ORDER.filter((unit) => requested.includes(unit));
let applied = 0;

registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (url !== target) return result;
    if (allFixed) {
      console.log('R31_UNIT=ALL R31_EDITS=0 (whole-file similarity-session.fixed.js)');
      return { ...result, source: readFileSync('artifacts/B05/m5/build/similarity-session.fixed.js', 'utf8') };
    }
    let source = baseSource;
    for (const unit of units) {
      for (const [before, after] of UNITS[unit]) {
        const parts = source.split(before);
        if (parts.length !== 2) {
          console.error(`R31 revert ${unit}: expected 1 occurrence, found ${parts.length - 1}`);
          process.exit(1);
        }
        source = parts.join(after);
        applied += 1;
      }
    }
    console.log(`R31_UNIT=${units.join(',')} R31_EDITS=${applied}`);
    return { ...result, source };
  },
});

const isMain = process.argv[1] && pathToFileURL(fileURLToPath(new URL(import.meta.url))).href
  === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const probe = readFileSync('artifacts/B05/m5/build/probe-r30-r12edges.mjs', 'utf8')
    .replaceAll('./src/', pathToFileURL('src/').href);
  await import('data:text/javascript;base64,' + Buffer.from(probe).toString('base64'));
}
