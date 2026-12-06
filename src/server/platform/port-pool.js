// Pixiv 端口池——唯一端口分配器（seq 92/93/94/818/1083/1084；方案卷一 §2 文件表、§1.4 egress）。
// 职责边界：
// - 只做分配/仲裁/资格记账；出网仍唯一经 http-get——调用方取得口后以 egress={kind:'port'} 出网，
//   本模块不发起任何网络请求（无守护进程、无定时器，同 1094 (2) 口径）。
// - 资格核验六项（R09-PORT-01：监听/有效Cookie/目标资源访问授权/出口健康/独立IP账号隔离/冷却状态）：
//   证据由调用方在请求时刻核验后经 setQualification 登记，本池不自测——「按核验且当前可用」中
//   的核验动作属调用方，池只消费登记结果。
// - 端口号 ≠ 独立出口数（R09-PORT-01）：出口事实只经 setExitMapping 登记（唯一登记口），
//   未登记＝未知（exitKey=null，不默认「每口独立出口」）；共享受限出口不并列计数，
//   换口时不互为主备；隔离判读唯一读点＝exitSharedWithOtherAccount（port-qualification 消费，
//   r6 R3-B01 生产读链）。出口观测登记的生产供给方＝B04 seq 239（G-CAND-251）。
// - 冷却（GM-196 seq 821）：429/服务端限流→markRateLimited（时长＝平台 Retry-After，非本池参数）；
//   冷却期内该口不参与分配；不得靠换口绕过——switchPort 拒绝 429，401/403/404/requires_login
//   保留权限/可见性/真实性核验，不伪装成换口可解故障。
// - 槽语义（R09-IMAGE-SHARED-03）：每口图片传输合计 3 槽（封面+预览+原图共争总额，非各类各3；
//   seq 93 (3) 例外：用户当前/已离开未完的高清详情专属通道不归本池——随详情簇移交 B05-03，
//   卷三 §7，故本池图片类别仅 cover/preview/original，image kind 收 detail 即抛错）。
//   Ajax 与图片池分账，各自满足（常规 3 在途；>100 慢批 2 重叠、起始间隔 1.8 秒）。
// - 批次间隔（R09-PORT-01）：>150 项图片大批次同口起始间隔至少 1 秒。
// - 仲裁（seq 94/818 GM-188）：只仲裁「下一次真正可授权的新释放槽」，绝不中止在途（无抢占 API）；
//   前台两类（高清预览/正式下载）高于后台（封面/预读/缓存整理），后台被压后不丢失不改判失败；
//   新释放槽优先当前等待的高清预览；正式下载以队列等待观测收敛防无限期饿死
//   （[选择]3：FAIRNESS_WAIT_MS 内置常数，原文明禁此刻规定秒数，不进 limits、不设配置项）。
// - 耗尽/全冷却（seq 92 (7)）：任务留队列不虚报完成、不无限同轮齐射；cancel 交既有退避/重试。
//   换口链上限 4 备用口（LIMITS.MAX_ALTERNATE_PORTS），耗尽返回 null，调用方上抛失败。
// - 请求链执行器 run()（seq 92 (4)(5) 换口纪律的唯一实现）：分配→传输→分类→仅出口侧线路
//   故障按核验且当前可用依次换口→429 冷却登记（不重发他口）。消费方：refresh、记录获取面；
//   B06 下载将来只调分配/释放（§7）。run 只在当前有可授予容量时执行——无可用容量立即返回
//   no_eligible_port（等待型容量由 acquire 的队列语义承载，消费者据 outcome 交既有退避），
//   不引入定时器（同 1094 (2) 无守护进程纪律）。
import { LIMITS } from './limits.js';
import { isLineFault } from './network-health.js';

// [选择]3（seq 94 (5)，fill.json 已登记）：饥饿恢复阈值。原文不定秒数/预留口数/抢占阈值——
// 采内置常数＋队列等待观测断言收敛；不放 limits.js（limits 只收原件可溯源值），无用户设置。
const FAIRNESS_WAIT_MS = 30000;
// 存在性多口判定的口数上限唯一出处：原口 1 + 备用最多 MAX_ALTERNATE_PORTS。
// 候选组合（wiring/artist-rename-startup.js）引用本导出，不再自行成形。
export const EXISTENCE_PORT_COUNT = 1 + LIMITS.MAX_ALTERNATE_PORTS;

// 存在性候选口排序的唯一实现：原口始终置首（即使已在池列表内），其余按池序去重，
// 总数不超过 maxPorts。R-05 要求复核先回到初查实际获授口，避免被备用口的 403 提前中止。
export function orderExistencePorts(originalPort, ports, maxPorts = EXISTENCE_PORT_COUNT) {
  const list = Array.isArray(ports) ? ports : [];
  const ordered = originalPort == null
    ? list
    : [originalPort, ...list.filter((port) => port !== originalPort)];
  return ordered.slice(0, maxPorts);
}

const IMAGE_CATEGORIES = new Set(['cover', 'preview', 'original']);
const AJAX_CATEGORIES = new Set(['catalog', 'detail']);
const TIERS = new Set(['preview', 'download', 'background']);

export function createPortPool({ now = () => Date.now() } = {}) {
  // @state-holder pixiv-port-pool — current exits, qualified credentials, occupied slots and queued grants.
  const ports = new Map();
  const waiters = []; // 追加序＝FIFO（enqueuedAt 单调由注入 now 保证；同刻按插入序）
  // 946/R-05 第 1 点：同批／同运行真实成功请求事实。只记「经池完整请求链成功」的口与账号；
  // 有界保留最近事实，读面按 since/accountUid 过滤（不做时间窗推断，调用方给运行起点）。
  const successLog = [];
  const SUCCESS_LOG_MAX = 64;

  function portState(port) {
    let s = ports.get(port);
    if (!s) {
      if (!LIMITS.PORT_CANDIDATES.includes(port)) throw new Error(`port_not_candidate:${port}`);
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
        lastSlowAjaxStart: 0,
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
    if (evidence.nodeIsolation !== true) failedItems.push('node_isolation');
    s.qualified = failedItems.length === 0;
    s.cookieAccountUid = s.qualified ? evidence.cookieAccountUid : null;
    s.cookies = s.qualified ? evidence.cookies : null;
    arbitrate();
    return { qualified: s.qualified, failedItems };
  }

  function setExitMapping(port, exitKey) {
    portState(port).exitKey = exitKey;
    if (exitKey === null) setQualification(port, {});
  }

  function exitOwner(exitKey, exceptPort) {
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
    s.cooldownUntil = now() + retryAfterMs;
    return s.cooldownUntil;
  }

  function portAvailableForTask(s, task, at = now()) {
    if (!s.qualified) return false;
    if (at < s.cooldownUntil) return false;
    if (task.accountUid != null && s.cookieAccountUid !== task.accountUid) return false;
    return true;
  }

  function hasQualifiedPort(accountUid) {
    return [...ports.values()].some((state) => state.qualified && state.cookieAccountUid === accountUid);
  }

  function eligible(s, task, at = now()) {
    if (!portAvailableForTask(s, task, at)) return false;
    if (task.kind === 'image') {
      if (s.imageSlots >= LIMITS.IMAGE_SLOTS_PER_PORT) return false;
      if (task.batchCount > LIMITS.IMAGE_LARGE_BATCH_MIN_SIZE
        && at - s.lastLargeImageStart < LIMITS.IMAGE_LARGE_BATCH_MIN_INTERVAL_MS) return false;
      return true;
    }
    if (s.ajaxInFlight >= LIMITS.AJAX_CONCURRENCY_PER_PORT) return false;
    if (task.batchCount > LIMITS.AJAX_SLOW_BATCH_MIN_SIZE) {
      if (s.ajaxSlowInFlight >= LIMITS.AJAX_SLOW_BATCH_MAX_OVERLAP) return false;
      if (at - s.lastSlowAjaxStart < LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS) return false;
    }
    return true;
  }

  function grant(task, s) {
    if (task.kind === 'image') {
      s.imageSlots += 1;
      if (task.batchCount > LIMITS.IMAGE_LARGE_BATCH_MIN_SIZE) s.lastLargeImageStart = now();
      return;
    }
    s.ajaxInFlight += 1;
    if (task.batchCount > LIMITS.AJAX_SLOW_BATCH_MIN_SIZE) {
      s.ajaxSlowInFlight += 1;
      s.lastSlowAjaxStart = now();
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

  function pickPort(task, onlyPort) {
    for (const p of LIMITS.PORT_CANDIDATES) {
      if (onlyPort != null && p !== onlyPort) continue;
      const s = ports.get(p);
      if (s && eligible(s, task)) return s;
    }
    return null;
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
      if (waiters.length === 0) return;
      const at = now();
      let best = null;
      for (const w of waiters) {
        const rank = rankOf(w, at);
        if (best && rank > best.rank) continue;
        for (const p of LIMITS.PORT_CANDIDATES) {
          if (w.onlyPort != null && p !== w.onlyPort) continue;
          const s = ports.get(p);
          if (!s || !eligible(s, w.task)) continue;
          if (!best || rank < best.rank) best = { waiter: w, s, rank };
          break;
        }
      }
      if (!best) return;
      waiters.splice(waiters.indexOf(best.waiter), 1);
      grant(best.waiter.task, best.s);
      best.waiter.resolve({
        port: best.s.port,
        cookies: best.s.cookies,
        release: () => releaseSlot(best.waiter.task, best.s),
      });
    }
  }

  function hasEligiblePort(task, onlyPort) {
    const at = now();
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
    const candidates = LIMITS.PORT_CANDIDATES.filter((port) => {
      const state = ports.get(port);
      return state && eligible(state, task, at);
    });
    const first = candidates[0];
    if (first === undefined) return [];
    const alternates = candidates.filter((port) => port !== first).slice(0, Math.max(0, maxPorts - 1));
    return [first, ...alternates];
  }

  function acquire(task, { onlyPort = null } = {}) {
    if (task.kind === 'image' && !IMAGE_CATEGORIES.has(task.category)) {
      throw new Error(`image_category_not_in_pool:${task.category}`);
    }
    if (task.kind === 'ajax' && !AJAX_CATEGORIES.has(task.category)) {
      throw new Error(`ajax_category_not_in_pool:${task.category}`);
    }
    if (!TIERS.has(task.tier)) throw new Error(`unknown_tier:${task.tier}`);
    const waiter = { task, onlyPort, enqueuedAt: now(), resolve: null, reject: null };
    const wait = new Promise((resolve, reject) => {
      waiter.resolve = resolve;
      waiter.reject = reject;
    });
    const handle = {
      wait,
      hasEligible: hasEligiblePort(task, onlyPort),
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
    successLog.push({ port, accountUid: accountUid ?? null, at });
    if (successLog.length > SUCCESS_LOG_MAX) successLog.shift();
  }

  // since 由调用方给出「同一运行」起点；accountUid 非空时只认该账号的成功事实。
  function hasSuccessSince(since, { accountUid = null } = {}) {
    return successLog.some(
      (entry) => entry.at >= since && (accountUid == null || entry.accountUid === accountUid),
    );
  }

  function switchPort({ port, outcome, tried, accountUid }) {
    if (outcome === 'http_429') return { allowed: false, reason: 'rate_limit_cooldown_gm196' };
    if (!isLineFault(outcome)) return { allowed: false, reason: 'not_a_switchable_failure' };
    const used = tried ?? [port];
    if (used.length - 1 >= LIMITS.MAX_ALTERNATE_PORTS) {
      return { allowed: true, next: null, reason: 'alternates_exhausted' };
    }
    const triedExits = new Set(used.map((p) => ports.get(p)?.exitKey).filter((k) => k != null));
    for (const p of LIMITS.PORT_CANDIDATES) {
      if (used.includes(p)) continue;
      const s = ports.get(p);
      if (!s || !s.qualified || now() < s.cooldownUntil) continue;
      if (accountUid != null && s.cookieAccountUid !== accountUid) continue;
      if (triedExits.has(s.exitKey)) continue;
      return { allowed: true, next: p, alternatesUsed: used.length - 1 };
    }
    return { allowed: true, next: null, reason: 'no_qualified_alternate' };
  }

  async function run(task, fn) {
    if (!pickPort(task, null)) {
      return { ok: false, outcome: 'no_eligible_port', result: null, port: null, tried: [] };
    }
    const tried = [];
    let onlyPort = null;
    for (;;) {
      const handle = acquire(task, onlyPort != null ? { onlyPort } : {});
      let grantResult;
      try {
        grantResult = await handle.wait;
      } catch (err) {
        return { ok: false, outcome: err?.code === 'cancelled' ? 'cancelled' : 'error', result: null, port: null, tried };
      }
      tried.push(grantResult.port);
      let res;
      try {
        res = await fn({ kind: 'port', port: grantResult.port }, grantResult.port, grantResult.cookies);
        const state = ports.get(grantResult.port);
        if (res?.outcome === 'requires_login' && state.qualified && state.cookies === grantResult.cookies) {
          setQualification(grantResult.port, {});
        }
      } finally {
        grantResult.release();
      }
      const outcome = res?.outcome ?? 'ok';
      if (outcome === 'ok') recordSuccess(grantResult.port, task.accountUid);
      if (outcome === 'http_429') {
        const retryAfter = Number(res?.retryAfter);
        if (Number.isFinite(retryAfter) && retryAfter > 0) markRateLimited(grantResult.port, retryAfter * 1000);
        return { ok: false, outcome, result: res, port: grantResult.port, tried };
      }
      if (!isLineFault(outcome)) return { ok: outcome === 'ok', outcome, result: res, port: grantResult.port, tried };
      const sw = switchPort({ port: grantResult.port, outcome, tried, accountUid: task.accountUid });
      if (!sw.allowed || sw.next == null) {
        return { ok: false, outcome, result: res, port: grantResult.port, tried };
      }
      onlyPort = sw.next;
    }
  }

  return {
    setQualification, setExitMapping, exitOwner, exitSharedWithOtherAccount, markRateLimited,
    existencePorts, acquire, switchPort, run, hasSuccessSince, hasQualifiedPort,
  };
}
