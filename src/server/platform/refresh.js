// Pixiv 启动查新作业（seq 90/1081 G-CAND-96/R09-FRESH-01；方案卷一 §1.1、§1.3；二审 r4 D4/D5）。
// - 每启动一轮（组合根 main.js 启动钩子调用一次；页面 F5 不触发新轮——轮次只在进程启动时开启，
//   轮内去重使重复 startRound 返回同一轮）。无手动查新、无定时每日查新（S09=B）、无新增设置/UI。
// - 缓存先行：轮次开启即发布缓存展示就绪事实（时间点先于任何在线核验完成——瀑布流不等在线检查；
//   展示读取面在 B05，本批只落时序事实）。缓存只用于快速展示/安全回退，绝不改写核验状态。
// - 逐账号一次在线新鲜性核验：目标＝本次启动所管理的每个 Pixiv 画师账号（account 表管理记录；
//   二审 r4 D4：授权身份 platform_account 只供凭据，不决定核验对象；解绑后自然不再发起）；
//   6 小时 TTL 即使未过也不构成跳过理由（缓存新鲜度只影响展示，不影响核验发起）。
// - 同轮去重：去重键＝画师账号 uid（同一稳定目标账号）；在途/已排队核验不重复；
//   请求凭据来自授权身份（platform_account，组合根注入 authorization 分辨），禁跨账号借用
//   （端口池资格按授权账号隔离，R09-PORT-01）。
// - 请求链经端口池唯一分配器（R09-PORT-01 全链路：目录 Ajax 属池内流量）；出口侧线路故障由
//   pool.run 按核验且当前可用依次换口（上限 4 备）；429 登记 GM-196 冷却不换口；
//   requires_login 撤销获授资格。若实际被拒的 Cookie 仍为设置页所存凭据，交登录域登记 812。
// - 失败处置：未完成核验记为未完成任务交既有合规退避，未完成事实同步落 fact-journal 可读载体
//   （二审 r4 D5、r5 B2：B06 恢复消费 RUN-04 按行读 JSONL 文件；不虚报完成、不把展示缓存当作核验成功、
//   不无限同轮齐射——同轮内每个账号最多一次重试尝试，其余交退避）。
// - 新发现作品经 backfill/admission 唯一准入（594 (1) 同一判定；GM-324/325 门控将来在
//   admission 上游拦截，B04，本批不建钩子）；不重下原图（页列表 JSON 除外，无字节传输）。

import { runObserved } from './request-chain.js';
import { takePreferred } from './artist-priority.js';

const CACHE_KIND = 'pixiv-profile-all';

function cacheKey(uid) {
  return `${CACHE_KIND}-${uid}`;
}

export function createStartupRefresh({
  db,
  login,
  authorization, // 授权身份分辨（组合根注入，D4）：() => { accountUid, cookies } | null
  clients,
  pool,
  governor,
  backfill,
  records,
  publish,
  journal, // 平台事实日志（D5）：未完成核验事实的唯一可读落盘载体
  observe = null, // 可选观测回调（B04 §3.3 接缝：crawl/port-observer.js#taskRecorder）；
                  // 只记录观测事实，不改本文件判定与退避分支（§14.1）
  now = () => Date.now(),
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}) {
  let round = null; // 活动轮次状态；null＝无在途轮

  // 目标枚举＝管理记录（account 表画师账号，二审 r4 D4）：不是登录授权身份（platform_account）。
  // 解绑（行删除）或归档后自然不再发起——枚举即事实，无旁路过滤。
  function managedAccounts() {
    return db
      .prepare(
        `SELECT artist_id, account_uid, display_name FROM account
          WHERE platform = 'P' AND status = 'active' ORDER BY id`,
      )
      .all();
  }

  // 组合根注入缓存治理的在途依赖集合（91 (2)b：有在途核验依赖的缓存条目不回收）。
  function inFlightCacheKeys() {
    return round ? [...round.keys] : [];
  }

  // seq 90 恢复链：读取上一进程留下的未完成核验事实；成功恢复后追加 recovered 事实，
  // 下一次启动不再重复消费。
  function pendingRecovery() {
    const pending = new Map();
    for (const fact of journal?.read?.() ?? []) {
      if (fact.platform !== 'P' || fact.accountUid == null) continue;
      if (fact.type === 'refresh_check_pending') pending.set(fact.accountUid, fact.reason);
      if (fact.type === 'refresh_check_recovered') pending.delete(fact.accountUid);
    }
    return pending;
  }

  // 单账号一次核验：经池完整请求链；成功→缓存条目更新＋差分准入；失败→按类分流。
  // 目标＝画师账号（account 表 uid）；凭据＝授权身份（authorization 分辨，仅用于授权，D4）。
  async function checkAccount(account) {
    const uid = account.account_uid;
    const auth = authorization();
    if (!auth || !auth.cookies) return { ok: false, reason: 'no_credential', retryable: false }; // 交重新授权
    const previous = governor.readResponse(CACHE_KIND, cacheKey(uid)); // 差分基＝旧缓存（读取先于写入）
    const accountUids = auth.detailAccountUids?.length ? auth.detailAccountUids : undefined;
    const task = {
      kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0,
      ...(accountUids ? { accountUids } : { accountUid: auth.accountUid }),
    };
    const r = await runObserved(pool, observe, task, async ({ egress, cookies, accountUid }) => {
      const sessionUid = accountUid ?? auth.accountUid;
      const res = await clients('P').fetchProfileAll(uid, { cookies, egress });
      if (res.outcome === 'requires_login' && cookies === login.cookiesFor('P', sessionUid)) {
        login.markSessionInvalid('P', sessionUid);
      }
      return res;
    });
    if (r.outcome === 'no_eligible_port' || r.outcome === 'cancelled' || r.outcome === 'error') {
      return { ok: false, reason: r.outcome, retryable: true };
    }
    if (r.ok) {
      const illustIds = r.result.illustIds;
      const prevIds = new Set(previous?.value?.illustIds ?? []);
      const pending = new Set(previous?.value?.pendingIds);
      let newWorks = 0;
      const toFetch = illustIds.filter(id => {
        if (prevIds.has(id)) return pending.has(id);
        newWorks++;
        return true;
      });
      let admitted = 0;
      const pendingIds = [];
      if (toFetch.length > 0) {
        // 新发现作品经同一准入（594 (1)）；记录构建经记录获取面（页列表 JSON，无原图字节）。
        const newRecords = await records.fetchIllustRecords('P', uid, toFetch, auth.accountUid, accountUids, r.result.galleryWorks);
        const result = await backfill.runBackfill('P', async () => newRecords);
        admitted = result.total;
        for (const record of newRecords) {
          if (!record.basicDetail || (record.pagesTotal != null && record.pagesComplete < record.pagesTotal)) {
            pendingIds.push(record.sourcePid);
          }
        }
      }
      // 目录已核验与逐件取数分开。下次在线目录仍含待补 PID 才重取，不在本轮绕过冷却。
      governor.writeResponse(CACHE_KIND, cacheKey(uid), { illustIds, ...(pendingIds.length && { pendingIds }) });
      publish({
        type: 'refresh_check_completed',
        platform: 'P',
        accountUid: uid,
        total: illustIds.length,
        newWorks,
        admitted,
        at: now(),
      });
      return { ok: true, total: illustIds.length, newWorks };
    }
    if (r.outcome === 'requires_login') {
      return { ok: false, reason: 'requires_login', retryable: false };
    }
    if (r.outcome === 'http_429') {
      // GM-196 冷却已由 pool.run 按 Retry-After 登记；冷却期内不重发、不齐射——交既有退避。
      // 冷却结束后的重试仍属同一轮（G-CAND-96：失败重试属于同一轮）。
      // 到期时刻只由池结算给出（单一权威），本文件不再解释 Retry-After。
      const retryAfterMs = Number(r.retryAfterMs);
      return {
        ok: false,
        reason: 'http_429',
        retryable: false,
        retryAfterMs: Number.isFinite(retryAfterMs) && retryAfterMs > 0 ? retryAfterMs : 0,
      };
    }
    // 其余（线路故障换口耗尽、5xx 等）：可重试，交同轮一次重试＋既有退避。
    return { ok: false, reason: r.outcome, retryable: true };
  }

  async function drain(state) {
    const selection = db.prepare('SELECT artist_id FROM artist_selection');
    let deadline = performance.now() + 4;
    for (;;) {
      while (state.queue.length > 0) {
        // Missing credentials can resolve synchronously across the entire account list.
        if (performance.now() >= deadline) {
          await new Promise(setImmediate);
          deadline = performance.now() + 4;
        }
        const item = takePreferred(state.queue, job => job.account.artist_id, selection.all().map(row => row.artist_id));
        const outcome = await checkAccount(item.account);
        if (outcome.ok) {
          state.completed.push({ accountUid: item.account.account_uid, ...outcome });
          if (item.recovered) {
            journal.append({
              type: 'refresh_check_recovered',
              platform: 'P',
              accountUid: item.account.account_uid,
              at: now(),
            });
          }
        } else if (outcome.retryAfterMs > 0 && item.attempt < 2) {
          // 429：冷却结束再试一次，仍在同一轮；不立刻齐射、不换口。
          state.retries.push({
            account: item.account,
            attempt: item.attempt + 1,
            recovered: item.recovered,
            at: now() + outcome.retryAfterMs,
          });
        } else if (outcome.retryable && item.attempt < 2) {
          state.queue.push({
            account: item.account,
            attempt: item.attempt + 1,
            recovered: item.recovered,
          });
        } else {
          state.pending.push({ accountUid: item.account.account_uid, reason: outcome.reason });
          // D5：未完成事实落可读载体（fact-journal JSONL，B06 恢复消费 RUN-04 按行读文件）——
          // 不止一次函数调用；round_completed 汇总只报计数，明细单事实单行。
          journal.append({
            type: 'refresh_check_pending',
            platform: 'P',
            accountUid: item.account.account_uid,
            reason: outcome.reason,
          });
        }
      }
      if (state.retries.length === 0) break;
      const earliest = state.retries.reduce((a, b) => (a.at <= b.at ? a : b));
      const delay = Math.max(0, earliest.at - now());
      if (delay > 0) await wait(delay);
      const due = state.retries.filter((retry) => retry.at <= earliest.at);
      state.retries = state.retries.filter((retry) => retry.at > earliest.at);
      state.queue.push(...due.map((retry) => ({
        account: retry.account,
        attempt: retry.attempt,
        recovered: retry.recovered,
      })));
    }
    const summary = {
      startedAt: state.startedAt,
      completed: state.completed,
      pending: state.pending,
    };
    publish({
      type: 'refresh_round_completed',
      completed: summary.completed.length,
      pending: summary.pending.length,
      at: now(),
    });
    round = null;
    state.resolveDone(summary);
    // 本轮期间出现重新获准：消费当次待办，另起一轮恢复核验；标志只消费一次，失败再挂账不循环。
    if (state.resumeRequested) queueMicrotask(resumePending);
  }

  // 开启一轮（启动一次；恢复轮可限定账号；重复调用去重——在途/已排队核验不重复建）。
  function startRound({ accounts: only = null } = {}) {
    if (round) return { deduped: true, done: round.done };
    const managed = managedAccounts();
    const accounts = only == null
      ? managed
      : managed.filter((account) => only.includes(account.account_uid));
    const pending = pendingRecovery();
    const byUid = new Map(accounts.map((account) => [account.account_uid, account]));
    const recovered = [...pending.keys()].filter((uid) => byUid.has(uid));
    if (recovered.length > 0) {
      publish({
        type: 'refresh_recovery_resumed',
        platform: 'P',
        accountUids: recovered,
        at: now(),
      });
    }
    const ordered = [
      ...recovered.map((uid) => byUid.get(uid)),
      ...accounts.filter((account) => !pending.has(account.account_uid)),
    ];
    // 缓存先行（同步发布，先于任何在线核验完成）：旧缓存保持可浏览，这里只报告就绪事实。
    const withCache = accounts.filter((a) => governor.readResponse(CACHE_KIND, cacheKey(a.account_uid)) != null);
    publish({
      type: 'refresh_cache_displayed',
      platform: 'P',
      accounts: accounts.length,
      withCache: withCache.length,
      at: now(),
    });
    const state = {
      startedAt: now(),
      queue: ordered.map((a) => ({
        account: a, attempt: 1, recovered: pending.has(a.account_uid),
      })),
      completed: [],
      pending: [],
      retries: [],
      keys: new Set(accounts.map((a) => cacheKey(a.account_uid))),
      resumeRequested: false,
      resolveDone: null,
    };
    const done = new Promise((resolve) => {
      state.resolveDone = resolve;
    });
    state.done = done;
    round = state;
    void drain(state).catch((err) => {
      // 防御：drain 内部未预期异常不挂死轮次——以 aborted 收口（核验逐账号已隔离）。
      round = null;
      publish({ type: 'refresh_round_aborted', reason: String(err?.message ?? err), at: now() });
      state.resolveDone({ startedAt: state.startedAt, completed: state.completed, pending: [{ reason: 'aborted' }] });
    });
    return { deduped: false, done };
  }

  // 重新获准/恢复入口（F-02）：重登成功回调调用；只消费待核验事实，不重复已完成的核验。
  function resumePending() {
    if (!authorization()) return { resumed: 0 };
    // 核验在途时待办可能尚未写入（失败事实在本轮结算时才落盘）：先记下恢复请求，
    // 由本轮收口后重读待办，不能因此刻为空就丢弃这次重新获准。
    if (round) {
      round.resumeRequested = true;
      return { resumed: 0, deferred: true };
    }
    const pending = pendingRecovery();
    if (pending.size === 0) return { resumed: 0 };
    const uids = managedAccounts()
      .filter((account) => pending.has(account.account_uid))
      .map((account) => account.account_uid);
    if (uids.length === 0) return { resumed: 0 };
    return { resumed: uids.length, ...startRound({ accounts: uids }) };
  }

  return { startRound, resumePending, inFlightCacheKeys };
}
