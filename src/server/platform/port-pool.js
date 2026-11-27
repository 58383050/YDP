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

const IMAGE_CATEGORIES = new Set(['cover', 'preview', 'original']);
const AJAX_CATEGORIES = new Set(['catalog', 'detail']);
const TIERS = new Set(['preview', 'download', 'background']);

export function createPortPool({ now = () => Date.now() } = {}) {
  const ports = new Map();
  const waiters = []; // 追加序＝FIFO（enqueuedAt 单调由注入 now 保证；同刻按插入序）

  function portState(port) {
    let s = ports.get(port);
    if (!s) {
      if (!LIMITS.PORT_CANDIDATES.includes(port)) throw new Error(`port_not_candidate:${port}`);
      s = {
        port,
        exitKey: null, // 出口事实未登记＝未知（r6 R3-B01：不得以端口号默认「每口独立出口」）；唯一登记口 setExitMapping
        qualified: false,
        cookieAccountUid: null,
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

  // 资格核验七项（seq 92 (3) 六项＋seq 239 节点互异）：任一项不过→该口不参与分配。
  // cookieAccountUid 必填非空（无 Cookie→资格不过，§11 行 10）；跨账号借用被 eligible 拒绝。
  // nodeIsolation（239）：true＝节点身份已核验且与他口互异；false＝共享同一上游节点；
  // null＝无节点证据（未核验）——两者都不合格并暂停（不同出口 IP 不能证明节点不同）。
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
    arbitrate(); // 资格恢复可能放行队首
    return { qualified: s.qualified, failedItems };
  }

  // 独立出口建模（seq 92 (3)「端口号多不代表实际独立出口数相同」）：同 exitKey 的口共享受限出口。
  // 出口事实的唯一登记口；登记供给方＝真实出口观测（B04 seq 239 承接），本池不自造出口标识。
  function setExitMapping(port, exitKey) {
    portState(port).exitKey = exitKey;
  }

  // 隔离证据查询（seq 92 (3)「独立 IP/账号隔离」；唯一生产读点＝port-qualification.js，
  // r6 R3-B01 读链）：该口出口当前是否已被其他账号的合格口占用。池是端口登记事实的唯一持有者，
  // 隔离比对读这里——核验方不另建第二份登记（同一事实单一表示）。
  // 返回三态：true＝已确认跨账号共享；false＝已登记且无跨账号共享；null＝出口未登记（未知——
  // 不得读成「已确认不共享」，G-CAND-251：可验证出口不足时端口标为不可用/待确认并暂停请求）。
  function exitSharedWithOtherAccount(port, accountUid) {
    const s = ports.get(port);
    if (!s || s.exitKey == null) return null; // 无状态/出口未登记＝事实未知
    for (const o of ports.values()) {
      if (
        o.port !== port &&
        o.exitKey === s.exitKey &&
        o.qualified &&
        o.cookieAccountUid != null &&
        o.cookieAccountUid !== accountUid
      ) {
        return true;
      }
    }
    return false;
  }

  // GM-196 冷却登记（seq 821/92 (5)）：时长来自平台 Retry-After，本池不自造秒数。
  function markRateLimited(port, retryAfterMs) {
    const s = portState(port);
    s.cooldownUntil = now() + retryAfterMs;
    return s.cooldownUntil;
  }

  function portAvailableForTask(s, task, at = now()) {
    if (!s.qualified) return false;
    if (at < s.cooldownUntil) return false;
    // 禁跨账号借 Cookie：任务账号必须与该口资格 Cookie 账号一致（seq 92 (3)）
    if (task.accountUid != null && s.cookieAccountUid !== task.accountUid) return false;
    return true;
  }

  function eligible(s, task) {
    const at = now();
    if (!portAvailableForTask(s, task, at)) return false;
    if (task.kind === 'image') {
      if (s.imageSlots >= LIMITS.IMAGE_SLOTS_PER_PORT) return false;
      if (
        task.batchCount > LIMITS.IMAGE_LARGE_BATCH_MIN_SIZE &&
        at - s.lastLargeImageStart < LIMITS.IMAGE_LARGE_BATCH_MIN_INTERVAL_MS
      ) {
        return false;
      }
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
    arbitrate(); // 新释放的槽进入仲裁（seq 94 (4)：只影响等待者，不触及在途）
  }

  // 候选序＝端口号升序（LIMITS.PORT_CANDIDATES 常量序）；「可用<候选」退化天然成立：
  // 未登记/未过资格的口直接跳过。onlyPort（seq 92 (4)(5) 换口纪律）：run() 换口重试时限定
  // 只授予 switchPort 选定的下一口（排除已试口/共享受限出口由 switchPort 保证），其余场景为 null。
  function pickPort(task, onlyPort) {
    for (const p of LIMITS.PORT_CANDIDATES) {
      if (onlyPort != null && p !== onlyPort) continue;
      const s = ports.get(p);
      if (s && eligible(s, task)) return s;
    }
    return null;
  }

  // 仲裁序（seq 94 (1)(2)(3) + GM-188）：0＝等待超阈值的正式下载（防饿死收敛）→ 1＝当前高清预览
  // → 2＝正式下载 → 3＝后台；同级 FIFO（后台内部顺序保留，封面不取消）。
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
      let best = null; // { waiter, s, rank }
      for (const w of waiters) {
        const rank = rankOf(w, at);
        if (best && rank > best.rank) continue; // 同级保持先到先得（FIFO）
        for (const p of LIMITS.PORT_CANDIDATES) {
          if (w.onlyPort != null && p !== w.onlyPort) continue;
          const s = ports.get(p);
          if (!s || !eligible(s, w.task)) continue;
          if (!best || rank < best.rank) best = { waiter: w, s, rank };
          break; // 该等待者取候选序首个合格口即可
        }
      }
      if (!best) return;
      waiters.splice(waiters.indexOf(best.waiter), 1);
      grant(best.waiter.task, best.s);
      best.waiter.resolve({
        port: best.s.port,
        release: () => releaseSlot(best.waiter.task, best.s),
      });
    }
  }

  // 申请一个口＋一份对应池位。立即授予或入队留置（不拒绝、不虚报完成——seq 92 (7)）。
  // task：{ kind:'image'|'ajax', category, tier:'preview'|'download'|'background',
  //         accountUid, batchCount }
  // 返回 { wait, cancel }：wait 兑现 { port, release }；cancel 仅对仍在队列的任务生效，
  // 已授予的占用一律经 release() 收口（完成/失败/取消/超时共用同一条释放路径）。
  function hasEligiblePort(task, onlyPort) {
    const at = now();
    for (const s of ports.values()) {
      if (onlyPort != null && s.port !== onlyPort) continue;
      if (portAvailableForTask(s, task, at)) return true;
    }
    return false;
  }

  function acquire(task, { onlyPort = null } = {}) {
    // 类别面（seq 93 (3) 例外边界）：图片仅三类；详情专属通道不归本池（移交 B05-03，卷三 §7）。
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
        // 同轮视口批量改档全部落定后再统一仲裁，防止只降完前一项就误把已解冷槽授给旧高档（F02）。
        scheduleArbitrate();
        return true;
      },
      cancel() {
        const i = waiters.indexOf(waiter);
        if (i === -1) return false; // 已授予：占用由 release() 收口
        waiters.splice(i, 1);
        const err = new Error('cancelled');
        err.code = 'cancelled';
        waiter.reject(err);
        return true;
      },
    };
    // 唯一授槽权威 arbitrate()：即使当前有可用空槽也须入队后按 rankOf 统一仲裁，
    // 禁止新后台请求绕过队列中已升档的前台等待者直接抢槽（F02）。
    waiters.push(waiter);
    arbitrate();
    return handle;
  }

  // 换口判定（seq 92 (4)(5)；R09-PORT-01）：只有「可通过合法切换出口处理的失败」＝出口侧线路
  // 故障（connection/timeout/read_failed，与 network-health 同一 isLineFault 分类器）才可换；
  // 429 走 GM-196 冷却不得换口绕过；401/403/404/requires_login/5xx 不是换口可解故障。
  // 候选＝已过资格且当前未冷却的口（未过资格者不为凑数参与），排除已试口与同 exitKey 口
  //（与失败端口共享同一受限出口者不并列），账号 Cookie 隔离同 eligible；上限 4 个备用口。
  // 已试口的出口事实缺失（null）不构造替代标识——没有的事实不进比对（r6 R3-B01）。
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

  // 经池完整请求链（seq 92 (4)(5)；消费方 refresh/记录获取面）：
  // 分配→fn({kind:'port',port}, port) 一次传输→分类→仅出口侧线路故障（isLineFault，与
  // network-health 同一分类器）按核验且当前可用依次换口重试（上限 4 备）→429 登记 GM-196
  // 冷却（Retry-After 秒，来自观察结果）不重发他口→401/403/404/登录态原样返回不伪装。
  // 换口重试经 acquire 的 onlyPort 限定只授予 switchPort 选定的下一口（sw.next），已试口
  // 不得复用——「最多 4 个不同备用端口」由 tried 无重复断言（单元 D2 用例）。
  // 返回 { ok, outcome, result, port, tried }；result＝fn 返回值原样。
  async function run(task, fn) {
    if (!pickPort(task, null)) {
      return { ok: false, outcome: 'no_eligible_port', result: null, port: null, tried: [] };
    }
    const tried = [];
    let onlyPort = null; // 换口后限定授予口；首次分配不限
    for (;;) {
      const handle = acquire(task, onlyPort != null ? { onlyPort } : {});
      let grant;
      try {
        grant = await handle.wait;
      } catch (err) {
        return { ok: false, outcome: err?.code === 'cancelled' ? 'cancelled' : 'error', result: null, port: null, tried };
      }
      tried.push(grant.port);
      let res;
      try {
        res = await fn({ kind: 'port', port: grant.port }, grant.port);
      } finally {
        grant.release();
      }
      const outcome = res?.outcome ?? 'ok';
      if (outcome === 'http_429') {
        const retryAfter = Number(res?.retryAfter);
        if (Number.isFinite(retryAfter) && retryAfter > 0) markRateLimited(grant.port, retryAfter * 1000);
        return { ok: false, outcome, result: res, port: grant.port, tried };
      }
      if (!isLineFault(outcome)) {
        return { ok: outcome === 'ok', outcome, result: res, port: grant.port, tried };
      }
      const sw = switchPort({ port: grant.port, outcome, tried, accountUid: task.accountUid });
      if (!sw.allowed || sw.next == null) {
        return { ok: false, outcome, result: res, port: grant.port, tried };
      }
      onlyPort = sw.next; // 下一轮只授予换口选定的口（排除已试，tried 无重复）
    }
  }

  return { setQualification, setExitMapping, exitSharedWithOtherAccount, markRateLimited, acquire, switchPort, run };
}
