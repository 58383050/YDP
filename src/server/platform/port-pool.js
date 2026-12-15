// Pixiv 端口池——唯一端口分配器（seq 92/93/94/818/1083/1084；方案卷一 §2 文件表、§1.4 egress）。
// 职责边界：
// - 只做分配/仲裁/资格记账；出网仍唯一经 http-get——调用方取得口后以 egress={kind:'port'} 出网，
//   本模块不发起任何网络请求（无守护进程；冷却唤醒为自终止一次性定时器）。
// - 资格核验六项（R09-PORT-01：监听/有效Cookie/目标资源访问授权/出口健康/独立IP账号隔离/冷却状态）：
//   证据由调用方在请求时刻核验后经 setQualification 登记，本池不自测——「按核验且当前可用」中
//   的核验动作属调用方，池只消费登记结果。
// - 端口号 ≠ 独立出口数（R09-PORT-01）：出口事实只经 setExitMapping 登记（唯一登记口），
//   未登记＝未知（exitKey=null，不默认「每口独立出口」）；共享受限出口不并列计数，
//   换口时不互为主备；隔离判读唯一读点＝exitSharedWithOtherAccount（port-qualification 消费，
//   r6 R3-B01 生产读链）。出口观测登记的生产供给方＝B04 seq 239（G-CAND-251）。
// - 冷却（GM-196 seq 821）：429/服务端限流→markRateLimited（时长＝平台 Retry-After）；
//   冷却期内该口不参与分配；不得靠换口绕过——switchPort 拒绝 429，其余权限/可见性/真实性
//   核验失败不伪装成换口可解故障。
// - 槽语义（R09-IMAGE-SHARED-03）：每口图片传输合计 3 槽（封面+预览+原图共争总额，非各类各3；
//   seq 93 (3) 例外：用户当前/已离开未完的高清详情专属通道不归本池——随详情簇移交 B05-03，
//   卷三 §7，故本池图片类别仅 cover/preview/original，image kind 收 detail 即抛错）。
//   Ajax 与图片池分账，慢批重叠和起始间隔见 LIMITS。
// - 批次间隔（R09-PORT-01）：>150 项图片大批次同口起始间隔至少 1 秒。
// - 仲裁（seq 94/818 GM-188）：只仲裁「下一次真正可授权的新释放槽」，绝不中止在途（无抢占 API）；
//   前台两类（高清预览/正式下载）高于后台（封面/预读/缓存整理），后台被压后不丢失不改判失败；
//   新释放槽优先当前等待的高清预览；正式下载以队列等待观测收敛防无限期饿死
//   （[选择]3：FAIRNESS_WAIT_MS 内置常数，原文明禁此刻规定秒数，不进 limits、不设配置项）。
// - 耗尽/全冷却（seq 92 (7)）：任务留队列不虚报完成、不无限同轮齐射；cancel 交既有退避/重试。
//   换口链上限 4 备用口（LIMITS.MAX_ALTERNATE_PORTS），耗尽返回 null，调用方上抛失败。
// - 请求链执行器 run()（seq 92 (4)(5) 换口纪律的唯一实现）：分配→传输→分类→仅出口侧线路
//   故障按核验且当前可用依次换口→429 冷却登记（不重发他口）。消费方：refresh、记录获取面；
//   无合资格端口返回 no_eligible_port；有资格但槽满或未到起始间隔时由 acquire 排队。
//   冷却到期用一次性唤醒定时器，只推动既有仲裁，不改请求行为。
import { LIMITS } from './limits.js';
import { nextAjaxStart } from './pixiv-ajax.js';
import { isLineFault } from './network-health.js';
import { parseRetryAfterMs } from './failure.js';
import { EXISTENCE_PORT_COUNT } from './port-existence.js';
import { createSuccessLog } from './port-success-log.js';
import { createRequestChain } from './request-chain.js';

// [选择]3（seq 94 (5)，fill.json 已登记）：饥饿恢复阈值。原文不定秒数/预留口数/抢占阈值，
// 采内置常数＋队列等待观测收敛；不进 limits.js、不设用户配置。
const FAIRNESS_WAIT_MS = 30000;
const IMAGE_CATEGORIES = new Set(['cover', 'preview', 'original']);
const AJAX_CATEGORIES = new Set(['catalog', 'detail']);
const TIERS = new Set(['preview', 'download', 'background']);

export function createPortPool({ now = () => Date.now(), candidates = () => LIMITS.PORT_CANDIDATES, owner } = {}) {
  // @state-holder pixiv-port-pool — current exits, qualified credentials, occupied slots and queued grants.
  const ports = new Map();
  const waiters = []; // 追加序＝FIFO（enqueuedAt 单调由注入 now 保证；同刻按插入序）
  const successLog = createSuccessLog();

  function portState(port) {
    let s = ports.get(port);
    if (!s) {
      if (!candidates().includes(port)) throw new Error(`port_not_candidate:${port}`);
      s = {
        port,
        exitKey: null,
        qualified: false,
        cookieAccountUid: null,
        cookies: null,
        cooldownUntil: 0,
        imageSlots: 0,
        ajaxInFlight: 0,
        ajaxSlowInFlight: 0,
        lastLargeImageStart: 0,
        nextAjaxStart: 0,
      };
      ports.set(port, s);
    }
    return s;
  }

  function setQualification(port, evidence) {
    const s = portState(port);
    const failedItems = [];
    if (!evidence.listener) failedItems.push('listener');
    if (!evidence.cookieAccountUid) failedItems.push('cookie');
    if (!evidence.resourceAccess) failedItems.push('resource_access');
    if (!evidence.exitHealth) failedItems.push('exit_health');
    if (!evidence.isolation) failedItems.push('isolation');
    if (evidence.cooldownClear === false) failedItems.push('cooldown');
    s.qualified = failedItems.length === 0 && candidates().includes(port);
    s.cookieAccountUid = s.qualified ? evidence.cookieAccountUid : null;
    s.cookies = s.qualified ? evidence.cookies : null;
    for (const waiter of [...waiters]) {
      if (waiter.task.kind !== 'ajax' && waiter.task.category !== 'cover') continue;
      if (hasEligiblePort(waiter.task, waiter.onlyPort, Infinity)) continue;
      waiters.splice(waiters.indexOf(waiter), 1);
      waiter.reject(Object.assign(new Error('no_eligible_port'), { code: 'no_eligible_port' }));
    }
    arbitrate();
    return { qualified: s.qualified, failedItems };
  }

  function setExitMapping(port, exitKey) {
    if (exitKey === null && !ports.has(port)) return;
    portState(port).exitKey = exitKey;
    if (exitKey === null) setQualification(port, {});
  }

  function exitOwner(exitKey, exceptPort) {
    const other = owner?.(exitKey);
    if (other != null && other !== exceptPort) return other;
    for (const state of ports.values()) {
      if (state.port !== exceptPort && state.exitKey === exitKey) return state.port;
    }
    return null;
  }

  function exitSharedWithOtherAccount(port, accountUid) {
    const s = ports.get(port);
    if (!s || s.exitKey == null) return null;
    for (const o of ports.values()) {
      if (o.port !== port && o.exitKey === s.exitKey && o.qualified
        && o.cookieAccountUid != null && o.cookieAccountUid !== accountUid) return true;
    }
    return false;
  }

  function markRateLimited(port, retryAfterMs) {
    const s = portState(port);
    const until = now() + retryAfterMs;
    // 冷却截止值唯一写入点：只允许延长，后到的较短 Retry-After 不得缩短已生效冷却。
    if (until > s.cooldownUntil) {
      s.cooldownUntil = until;
    }
    return s.cooldownUntil;
  }

  let cooldownTimer = null;
  // 冷却和批次间隔共用一次性唤醒。
  function scheduleCooldownWake() {
    if (cooldownTimer != null) clearTimeout(cooldownTimer);
    cooldownTimer = null;
    if (waiters.length === 0) return;
    let next = Infinity;
    for (const s of ports.values()) {
      if (s.cooldownUntil > now()) next = Math.min(next, s.cooldownUntil);
      for (const { task } of waiters) {
        const start = earliestStart(s, task);
        if (start > now()) next = Math.min(next, start);
      }
    }
    if (!Number.isFinite(next)) return;
    cooldownTimer = setTimeout(() => {
      cooldownTimer = null;
      arbitrate();
    }, Math.max(0, next - now()));
    if (!waiters.some(({ task }) => task.kind === 'ajax')) cooldownTimer.unref?.();
  }

  function portAvailableForTask(s, task, at = now()) {
    if (!s.qualified) return false;
    if (at < s.cooldownUntil) return false;
    if (task.accountUids && !task.accountUids.includes(s.cookieAccountUid)) return false;
    if (task.accountUid != null && s.cookieAccountUid !== task.accountUid) {
      return task.category === 'cover' && task.usePortIdentity && Boolean(s.cookies);
    }
    return true;
  }

  function hasQualifiedPort(accountUid) {
    return [...ports.values()].some((state) => state.qualified && state.cookieAccountUid === accountUid);
  }

  function eligible(s, task, at = now()) {
    if (!portAvailableForTask(s, task, at)) return false;
    if (at < earliestStart(s, task)) return false;
    if (task.kind === 'image') return s.imageSlots < LIMITS.IMAGE_SLOTS_PER_PORT;
    return s.ajaxInFlight < LIMITS.AJAX_CONCURRENCY_PER_PORT
      && (task.batchCount <= LIMITS.AJAX_SLOW_BATCH_MIN_SIZE || s.ajaxSlowInFlight < LIMITS.AJAX_SLOW_BATCH_MAX_OVERLAP);
  }

  function grant(task, s) {
    if (task.kind === 'image') {
      s.imageSlots += 1;
      if (task.batchCount > LIMITS.IMAGE_LARGE_BATCH_MIN_SIZE) s.lastLargeImageStart = now();
      return;
    }
    s.ajaxInFlight += 1;
    s.nextAjaxStart = nextAjaxStart(now());
    if (task.batchCount > LIMITS.AJAX_SLOW_BATCH_MIN_SIZE) {
      s.ajaxSlowInFlight += 1;
    }
  }

  function releaseSlot(task, s) {
    if (task.kind === 'image') s.imageSlots -= 1;
    else {
      s.ajaxInFlight -= 1;
      if (task.batchCount > LIMITS.AJAX_SLOW_BATCH_MIN_SIZE) s.ajaxSlowInFlight -= 1;
    }
    arbitrate();
  }

  // 请求链结算唯一入口：429 冷却必须先登记，再释放槽位并仲裁下一槽；否则已排队的
  // 消费者会在冷却生效前拿到同一口（F-04）。成功事实也只在此登记。
  function settleGrant(task, s, result) {
    const outcome = result === undefined ? null : (result?.outcome ?? (result?.ok ? 'ok' : 'error'));
    let retryAfterMs = 0;
    if (outcome === 'http_429') {
      const waitMs = parseRetryAfterMs(result?.retryAfter, now()) || 60000;
      for (const peer of ports.values()) {
        if (peer === s || peer.cookieAccountUid === task.accountUid) markRateLimited(peer.port, waitMs);
      }
      // 消费者拿到的重试期限＝本池冷却事实的剩余量（只延长语义下可能与本次 Retry-After 不同）。
      retryAfterMs = Math.max(0, s.cooldownUntil - now());
    } else if (outcome === 'ok') {
      recordSuccess(s.port, task.accountUid);
    }
    releaseSlot(task, s);
    return retryAfterMs > 0 ? { outcome, retryAfterMs } : { outcome };
  }

  function makeGrant(waiter, s) {
    let released = false;
    const granted = { ...waiter.task, accountUid: s.cookieAccountUid };
    return {
      port: s.port,
      accountUid: s.cookieAccountUid,
      cookies: s.cookies,
      release(result) {
        if (released) return { outcome: null };
        released = true;
        return settleGrant(granted, s, result);
      },
    };
  }

  function earliestStart(s, task) {
    if (task.kind === 'image') return task.batchCount > LIMITS.IMAGE_LARGE_BATCH_MIN_SIZE
      ? s.lastLargeImageStart + LIMITS.IMAGE_LARGE_BATCH_MIN_INTERVAL_MS : 0;
    return s.nextAjaxStart;
  }

  function rankOf(waiter, at) {
    const { tier } = waiter.task;
    if (tier === 'download' && at - waiter.enqueuedAt >= FAIRNESS_WAIT_MS) return 0;
    if (tier === 'preview') return 1;
    if (tier === 'download') return 2;
    return 3;
  }

  let arbitrateQueued = false;
  function scheduleArbitrate() {
    if (arbitrateQueued) return;
    arbitrateQueued = true;
    queueMicrotask(() => {
      arbitrateQueued = false;
      arbitrate();
    });
  }

  function arbitrate() {
    for (;;) {
      if (waiters.length === 0) return scheduleCooldownWake();
      const at = now();
      let best = null;
      for (const w of waiters) {
        if (!gateOpen(w, at)) continue;
        const rank = rankOf(w, at);
        if (best && rank > best.rank) continue;
        for (const p of candidates()) {
          if (w.onlyPort != null && p !== w.onlyPort) continue;
          const s = ports.get(p);
          if (!s || !eligible(s, w.task)) continue;
          if (!best || rank < best.rank) best = { waiter: w, s, rank };
          break;
        }
      }
      if (!best) return scheduleCooldownWake();
      waiters.splice(waiters.indexOf(best.waiter), 1);
      grant(best.waiter.task, best.s);
      best.waiter.resolve(makeGrant(best.waiter, best.s));
    }
  }

  // 等待者当前可竞争的端口：与仲裁的候选关系同一判据（指定口＋资格/冷却/账号），
  // 只是不把「此刻是否有空槽」算进去——排位描述的是顺序，不是容量。
  function competingPorts(waiter, at) {
    if (!gateOpen(waiter, at)) return [];
    const list = [];
    for (const p of candidates()) {
      if (waiter.onlyPort != null && p !== waiter.onlyPort) continue;
      const s = ports.get(p);
      if (s && portAvailableForTask(s, waiter.task, at)) list.push(p);
    }
    return list;
  }

  // 队列位置与仲裁共用排序权威 rankOf，且只计能竞争同一槽类与同一端口的等待者：
  // 图片下载不占 Ajax 详情的位置，只可用 7912 的请求也不占 7911 的位置。
  function queuePosition(waiter, at = now()) {
    const index = waiters.indexOf(waiter);
    if (index === -1) return null;
    const mine = competingPorts(waiter, at);
    if (mine.length === 0) return null;
    const myRank = rankOf(waiter, at);
    let ahead = 0;
    for (let i = 0; i < waiters.length; i += 1) {
      const other = waiters[i];
      if (other === waiter || other.task.kind !== waiter.task.kind) continue;
      const rank = rankOf(other, at);
      if (rank > myRank || (rank === myRank && i > index)) continue;
      if (competingPorts(other, at).some((port) => mine.includes(port))) ahead += 1;
    }
    return ahead;
  }

  function hasEligiblePort(task, onlyPort, at = now()) {
    for (const s of ports.values()) {
      if (onlyPort != null && s.port !== onlyPort) continue;
      if (portAvailableForTask(s, task, at)) return true;
    }
    return false;
  }

  // 只读列表：原口 1 + 备用最多 MAX_ALTERNATE_PORTS，合计最多 EXISTENCE_PORT_COUNT。
  // accountUid 非空时只返回该账号的合格口（F-02：不同账号的口不得混入同一次确认）。
  function existencePorts({
    at = now(), maxPorts = EXISTENCE_PORT_COUNT, accountUid = null,
  } = {}) {
    const task = {
      kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0, accountUid,
    };
    const available = candidates().filter((port) => {
      const state = ports.get(port);
      return state && eligible(state, task, at);
    });
    return available.slice(0, Math.max(1, maxPorts));
  }

  // 详情专属通道的端口清单（seq 96）：合格、未冷却、账号匹配的全部候选口；
  // 不计普通 3 槽（G102 例外），但默认只给仍有 Ajax 容量的口（F-04：不得绕过 Ajax 槽）；
  // 不在这里做换口次数上限（G101 允许用尽 8 口）。
  function detailPorts({ accountUid = null, accountUids, at = now(), capacity = true } = {}) {
    const task = {
      kind: 'ajax', category: 'detail', tier: 'preview', accountUid, accountUids, batchCount: 0,
    };
    return candidates()
      .map((port) => ports.get(port))
      .filter((state) => state && (capacity ? eligible : portAvailableForTask)(state, task, at))
      .map((state) => ({ port: state.port, cookies: state.cookies }));
  }

  // 冷却剩余期限只读查询：已按 429 排期的消费者在真正重发前核对同一口是否被后到的
  // 429 延长（F-04 r7）；截止值仍只由 settleGrant→markRateLimited 写入。
  function cooldownRemaining(port, at = now()) {
    const s = ports.get(port);
    return s ? Math.max(0, s.cooldownUntil - at) : 0;
  }

  // 原口冷却闸门（F-04 r8）：因 429 排期的重试重新入池时，在原获授口冷却到期前
  // 不参与任何端口的授槽；截止值仍只读自 markRateLimited 写入的同一事实。
  // gatePort 只来自 makeGrant 授出的端口，其状态必在 ports 中。
  function gateOpen(waiter, at = now()) {
    if (waiter.gatePort == null) return true;
    return at >= ports.get(waiter.gatePort).cooldownUntil;
  }

  function acquire(task, { onlyPort = null, gatePort = null, usePortIdentity = false } = {}) {
    if (usePortIdentity) task = { ...task, usePortIdentity };
    if (task.kind === 'image' && !IMAGE_CATEGORIES.has(task.category)) {
      throw new Error(`image_category_not_in_pool:${task.category}`);
    }
    if (task.kind === 'ajax' && !AJAX_CATEGORIES.has(task.category)) {
      throw new Error(`ajax_category_not_in_pool:${task.category}`);
    }
    if (!TIERS.has(task.tier)) throw new Error(`unknown_tier:${task.tier}`);
    const waiter = { task, onlyPort, gatePort, enqueuedAt: now(), resolve: null, reject: null };
    const wait = new Promise((resolve, reject) => {
      waiter.resolve = resolve;
      waiter.reject = reject;
    });
    const handle = {
      wait,
      hasEligible: hasEligiblePort(task, onlyPort),
      position() {
        return queuePosition(waiter);
      },
      setTier(tier) {
        if (!TIERS.has(tier) || !waiters.includes(waiter)) return false;
        if (waiter.task.tier === tier) return false;
        waiter.task = { ...waiter.task, tier };
        scheduleArbitrate();
        return true;
      },
      cancel() {
        const i = waiters.indexOf(waiter);
        if (i === -1) return false;
        waiters.splice(i, 1);
        scheduleCooldownWake();
        const err = new Error('cancelled');
        err.code = 'cancelled';
        waiter.reject(err);
        return true;
      },
    };
    waiters.push(waiter);
    arbitrate();
    return handle;
  }

  // 成功事实只由 run() 在 outcome==='ok' 时登记；调用方不得自报成功（唯一写点）。
  function recordSuccess(port, accountUid, at = now()) {
    successLog.record(port, accountUid, at);
  }

  function hasSuccessSince(since, options) {
    return successLog.hasSince(since, options);
  }

  function switchPort({ port, outcome, tried, accountUid }) {
    if (outcome === 'http_429') return { allowed: false, reason: 'rate_limit_cooldown_gm196' };
    if (!isLineFault(outcome)) return { allowed: false, reason: 'not_a_switchable_failure' };
    const used = tried ?? [port];
    if (used.length - 1 >= LIMITS.MAX_ALTERNATE_PORTS) {
      return { allowed: true, next: null, reason: 'alternates_exhausted' };
    }
    const triedExits = new Set(used.map((p) => ports.get(p)?.exitKey).filter((k) => k != null));
    for (const p of candidates()) {
      if (used.includes(p)) continue;
      const s = ports.get(p);
      if (!s || !s.qualified || now() < s.cooldownUntil) continue;
      if (accountUid != null && s.cookieAccountUid !== accountUid) continue;
      if (triedExits.has(s.exitKey)) continue;
      return { allowed: true, next: p, alternatesUsed: used.length - 1 };
    }
    return { allowed: true, next: null, reason: 'no_qualified_alternate' };
  }

  const run = createRequestChain({
    acquire,
    switchPort,
    hasPort: hasEligiblePort,
    sameCredential: (port, cookies) => {
      const s = ports.get(port);
      return s != null && s.qualified && s.cookies === cookies;
    },
    disqualify: (port) => setQualification(port, {}),
    isLineFault,
  });

  return {
    hasInFlight(port) {
      const state = portState(port);
      return state.ajaxInFlight + state.imageSlots > 0;
    },
    setQualification, setExitMapping, exitOwner, exitSharedWithOtherAccount,
    existencePorts, detailPorts, cooldownRemaining, acquire, switchPort, run,
    hasSuccessSince, hasQualifiedPort,
  };
}
