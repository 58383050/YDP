// 端口观测（B04 M3；方案 §3.3/§8.6/§11 P8）。职责两半：
// 1. 记录面：record/completeObservation 经 crawl/repository.js 唯一写者落 port_observation
//    （本文件不持 SQL，§3.2-1）；taskRecorder(task) 供组合根注入 refresh/backfill 的可选
//    记录回调——一次 pool.run 请求链的逐次尝试共享同一 chainId，换口表现为同链跨端口行
//    （236 切换 L 级分类与 234 切换结果四态的唯一证据载体）。
// 2. seq 239 出口观测登记链：启动窗逐候选口经既有 http-get（egress:{kind:'port'}）做一次
//    出口观测，取得可验证出口事实＝真实出口公网 IP；可验证且无冲突 → 经池既有 setExitMapping
//    （唯一登记口，本批为其首个生产调用方）登记；同一出口 IP 已被他口占用 → 该口不登记
//    ＋冲突证据行落表；观测失败/回显不可解析 → 不登记（exitKey 保持 null，隔离三态未知，
//    由既有资格链判整口待确认并暂停）。占用判定读取池的实时出口映射。
//    观测目标＝公网出口回显端点（[选择] §11 P8，组合根注入 echoUrl）；
//    port-observer.js 已登记入出网白名单（egress-whitelist.test.js，与各批同法）。
// 上游节点与公网出口由同一出口检查记录；资格只使用本次运行的最新检查。
// 约束执行＝既有资格链：exitKey null → exitSharedWithOtherAccount 三态 null → isolation=null
// → 整口不合格并暂停（r5/r6 已实装）；登记前比对已登记出口，同一出口 IP 只归一个口。
import { createExitCache, parseExitIp } from '../platform/exit-ip.js';
import { createPortRun } from './port-run.js';
import { randomUUID } from 'node:crypto';
import { LIMITS } from '../platform/limits.js';
import { AUXILIARY_SOURCE_PORTS } from '../platform/egress-ports.js';
import { setTimeout as wait } from 'node:timers/promises';
import { httpGet, retirePortAgent } from '../platform/http-get.js';
import { isLineFault } from '../platform/network-health.js';
import {
  buildPortView,
  buildRuntimeView,
  portWindowSnapshot,
} from './port-observer-query.js';
import { readPortWindows } from './port-history.js';

const EXIT_CHECK_KIND = 'exit-check';

export function createPortObserver({
  priorRun,
  repository,
  pool,
  clock = () => Date.now(),
  echoUrl, // 公网出口回显端点（组合根注入；测试注入本地假回显，§11 P8）
  publish = () => {}, // SSE crawl-changed 发布回调（组合根注入；观测事实变更提示）
  isolationAccountUid = () => null, // 隔离比对账号（组合根注入：授权身份 uid）
  cacheStats = () => ({ entries: 0, unreadable: 0 }), // 263 缓存健康读面（组合根注入 cache-governor 只读统计）
  coverStats,
  candidates = LIMITS.PORT_CANDIDATES, // 候选口（缺省＝既有导出常量）
  readNode = async () => null,
  nodeExitStore = null,
  preferNodes,
  sitePorts,
  runStart = clock(), // 本运行起点（219/224 过期判定、220/221「本次运行」口径的唯一边界）
  probe = httpGet, // 出网通道（唯一出网点缺省；集成测试注入同签名通道把候选口映射到本地假代理线——
                   // 真机候选口已被本地代理客户端常驻占用，测试不与其抢绑定；egress 形态不变）
}) {
  const cache = createExitCache(clock);
  const collectionId = randomUUID();
  const run = createPortRun(repository, runStart, priorRun);
  const observationDetail = (detail) => ({ ...detail, collectionId });
  let history = priorRun ? new Map() : readPortWindows(repository);
  priorRun?.then(previous => {
    history = previous.windows;
    publish({ kind: 'port-history' });
  });
  // @state-holder port-window-samples — latest proven GET projection per port, flushed by orderly exit.
  const sampledWindows = new Map();
  // @state-holder port-exit-observations — only the latest in-flight observation can register an exit per port.
  const pendingExits = new Map();
  // ---- 记录面（唯一写者＝repository）----

  // 追加一条观测（kind: 'request' | 'exit-check'；outcome: pending/ok/4xx/429/network_error）。
  // 发布 crawl-changed（载荷＝变了什么提示，不推全量；§5.2 单事件类，前端重取对应 GET）。
  function record(entry) {
    const observation = {
      port: entry.port,
      ts: entry.ts ?? clock(),
      kind: entry.kind,
      outcome: entry.outcome,
      status: entry.status ?? null,
      nodeRef: entry.nodeRef ?? null,
      exitIp: entry.exitIp ?? null,
      verified: entry.verified ?? 0,
      detail: observationDetail(entry.detail),
    };
    const id = repository.appendPortObservation(observation);
    run.append(id, observation);
    publish({ kind: 'port-observation', port: entry.port });
    return id;
  }

  // 236 L1→L2/L3：pending 行翻转最终结果（同一观测的完成步；226 一行错误摘要在此脱敏收口——
  // 写入侧只存去敏摘要，不含 Cookie/代理认证/令牌/完整代理 URL，246 断言对象）。
  function completeObservation(id, patch) {
    const updated = repository.completePortObservation(id, {
      outcome: patch.outcome,
      status: patch.status ?? (patch.outcome === 'network_error' ? 0 : null),
      detail: observationDetail(patch.detail),
    });
    if (updated != null) {
      run.complete(id, updated);
      publish({ kind: 'port-observation', port: updated.port });
    }
    return updated;
  }

  // 请求链记录器：组合根注入 refresh/backfill（§3.3 可选记录回调，不改其判定与退避分支）。
  // attempt(port) 在请求发出时落 pending 行（在途证据＋L1 待判定态）；
  // done(token, res) 在 HTTP 层拿到真实结果时翻转，保留 status、errorKind 和响应头。
  function taskRecorder(task) {
    const chainId = `chain-${clock()}-${Math.random().toString(36).slice(2, 8)}`;
    const starts = new Map();
    const detail = {
      chainId, kind: task?.kind ?? null, category: task?.category ?? null, batchCount: task?.batchCount ?? null,
      source: task?.source, phase: task?.phase, variant: task?.variant,
    };
    return {
      attempt(port) {
        const ts = clock();
        const id = record({ port, ts, kind: 'request', outcome: 'pending', detail });
        starts.set(id, ts);
        return id;
      },
      done(token, res) {
        if (token == null) return;
        const outcome = res == null ? 'network_error' : mapOutcome(res);
        const elapsedMs = Math.max(0, clock() - starts.get(token));
        starts.delete(token);
        completeObservation(token, {
          outcome,
          status: res?.status ?? (res?.errorKind != null ? 0 : null),
          detail: {
            ...detail, elapsedMs,
            // 246 脱敏：只存错误类摘要，不透传任何凭据/密钥/完整代理 URL。
            error: outcome === 'ok' ? null : errorSummary(res),
            retryAfter: res?.headers?.retryAfter ?? null,
          },
        });
      },
    };
  }

  function mapOutcome(res) {
    if (res?.errorKind != null) return 'network_error';
    if (res.status == null) return res.ok ? 'ok' : 'network_error';
    if (res.status === 429) return '429';
    // E13：4xx 与 5xx 分开归类——服务端错误不得计入 4xx（统计与显示口径一致）。
    if (res.status >= 500) return '5xx';
    if (res.status >= 400) return '4xx';
    return 'ok';
  }

  function errorSummary(res) {
    if (res?.errorKind != null) return `network ${res.errorKind}`;
    if (res?.status != null) return `HTTP ${res.status}`;
    return 'unknown error';
  }

  // ---- seq 239 出口观测登记链（启动窗；先于资格核验）----

  // 单口探测（并行发起点）：只发出网请求并归一失败形态，不做登记决策
  // （决策在 observeExits 内按候选口序串行裁决——同一出口 IP 的占用判定必须确定）。
  async function probeOneExit(port) {
    try {
      return await probe(echoUrl, { timeoutMs: 8000, freshProxy: true, egress: { kind: 'port', port } });
    } catch {
      return { ok: false, errorKind: 'connection', status: 0, body: '' };
    }
  }

  // 单口占用判定与池登记在同一同步步骤完成。
  function decideExitRegistration(port, { res, nodeRef, ip, cached }) {
    if (!cached) cache.invalidate(port);
    if (ip == null) {
      if (!cached && nodeRef != null) nodeExitStore?.invalidate(nodeRef);
      // 239：可验证不足 → 不登记（exitKey 保持 null → 既有资格链判待确认并暂停）＋观测行留痕。
      record({
        port,
        kind: EXIT_CHECK_KIND,
        outcome: res.ok ? '4xx' : 'network_error',
        status: res.ok ? res.status : null,
        nodeRef,
        detail: { error: res.ok ? 'exit echo unparseable' : `network ${res.errorKind ?? 'connection'}` },
      });
      return { port, registered: false, ip: null };
    }
    if (!cached && nodeRef != null) nodeExitStore?.save(nodeRef, ip);
    const owner = pool.exitOwner(ip, port);
    if (owner != null) {
      // 239：同一出口 IP 已被他口占用 → 不登记＋冲突证据行（「保存冲突证据」）。
      record({
        port,
        kind: EXIT_CHECK_KIND,
        outcome: 'ok',
        nodeRef,
        exitIp: ip,
        verified: 0,
        detail: { conflictWith: owner, error: `exit ip already owned by port ${owner}` },
      });
      return { port, registered: false, ip, conflictWith: owner };
    }
    // 可验证且无冲突：池既有 setExitMapping 唯一登记口（exitKey＝出口 IP，池单键语义）。
    if (!cached) cache.save(port, ip, nodeRef);
    pool.setExitMapping(port, ip);
    record({ port, kind: EXIT_CHECK_KIND, outcome: 'ok', exitIp: ip, verified: 1, nodeRef, detail: cached ? { cached: true } : undefined });
    return { port, registered: true, ip };
  }

  preferNodes?.attachFailover?.({
    probe,
    readNode,
    retireAgent: retirePortAgent,
    onSwitched({ port, toIp, nodeRef }) {
      decideExitRegistration(port, { res: { ok: true, status: 200 }, ip: toIp, nodeRef, cached: false });
      publish({ kind: 'exit-observation' });
    },
  });

  // 逐候选口观测：并行探测（每口独立出网，最慢口决定窗口）＋按候选口序串行裁决登记。
  // 并行完成序不得影响登记/冲突判定（seq 239 同 IP 占用判定的确定性）。
  // 返回逐口结果（断言载体：登记/冲突/失败三类样本）。
  async function observeExits(port, signal, hooks) {
    const targets = port === undefined ? (sitePorts?.original() ?? candidates) : Array.isArray(port) ? port : [port];
    if (!targets.length) return [];
    const observation = { assigning: false };
    const isCurrent = target => !signal?.aborted && pendingExits.get(target) === observation &&
      (!sitePorts || sitePorts.pixiv().includes(target));
    for (const target of targets) pendingExits.set(target, observation);
    const [fixed] = targets;
    const verified = new Map();
    function pause() {
      observation.assigning = true;
      for (const target of targets) {
        if (isCurrent(target)) pool.setExitMapping(target, null);
      }
    }
    async function sample(target, expected) {
      const before = await readNode(target);
      if (port === undefined) {
        const persisted = before != null ? nodeExitStore?.get(before) : null;
        if (persisted && (!expected || persisted === expected.ip)) {
          return { ip: persisted, nodeRef: before, cached: true };
        }
        const cached = persisted == null ? cache.read(target, before) : null;
        if (cached && (!expected || (!expected.changed && cached === expected.ip))) {
          return { ip: cached, nodeRef: before, cached: true };
        }
      }
      let res = await probeOneExit(target);
      if (target === fixed && port === undefined && preferNodes && isLineFault(res.errorKind) && isCurrent(target)) {
        res = await probeOneExit(target);
      }
      const after = before == null ? null : await readNode(target);
      if (before && after && before !== after) {
        return { res: { ok: false, errorKind: 'selection_changed' }, nodeRef: null };
      }
      const ip = res.ok && res.status === 200 && !res.wrongEndpoint ? parseExitIp(res.body) : null;
      return { res, ip, nodeRef: after };
    }
    async function verify(target, expected) {
      const result = await sample(target, expected);
      if (!isCurrent(target) || result.ip !== expected.ip) return false;
      verified.set(target, result);
      return true;
    }
    let reservation;
    let plan;
    let interrupted = false;
    if (port === undefined && preferNodes) {
      // 固定口决定整个候选池的排重。仅线路中断时在原口重新取证一次。
      reservation = await sample(fixed);
      const reservedIp = reservation.ip ?? null;
      plan = await preferNodes({
        reservedIp, echoUrl, probe, verify, signal,
        targets: targets.slice(1),
        isCurrent: target => isCurrent(target) && !pool.hasInFlight(target),
        async beforeAssign() {
          pause();
          const until = Date.now() + 8000;
          while (targets.some(target => isCurrent(target) && pool.hasInFlight(target)) && Date.now() < until) await wait(50);
          for (const target of targets) {
            if (isCurrent(target)) retirePortAgent(target);
          }
        },
      }).catch(() => {
        interrupted = observation.assigning;
        return new Map();
      });
    }
    if (!observation.assigning) pause();
    const probes = await Promise.all(targets.map(async target => {
      if (!isCurrent(target)) return;
      if (target === fixed && reservation) return reservation;
      const expected = plan?.get(target);
      if (!expected) {
        if (plan && (interrupted || pool.hasInFlight(target))) {
          return { res: { ok: false, errorKind: 'selection_unverified' }, nodeRef: null };
        }
        return sample(target);
      }
      if (verified.has(target)) {
        const result = verified.get(target);
        const current = await readNode(target);
        if (!current || !result.nodeRef || current === result.nodeRef) return result;
      } else if (await verify(target, expected)) return verified.get(target);
      if (isCurrent(target)) await expected.rollback().catch(() => {});
      return { res: { ok: false, errorKind: 'selection_unverified' }, nodeRef: null };
    }));
    const results = targets.flatMap((target, i) => {
      if (pendingExits.get(target) !== observation) return [];
      const current = isCurrent(target);
      pendingExits.delete(target);
      if (!current) return [];
      if (probes[i].ip == null && isLineFault(probes[i].res?.errorKind)) {
        hooks?.onLineFault?.(target, probes[i].res.errorKind);
      }
      return [decideExitRegistration(target, probes[i])];
    });
    if (signal?.aborted) return [];
    publish({ kind: 'exit-observation' });
    return results;
  }

  function checkpointLastReliableWindows() {
    if (sampledWindows.size === 0) return;
    repository.transaction(() => {
      for (const { rowId, window } of sampledWindows.values()) {
        repository.savePortWindowCheckpoint(collectionId, rowId, window);
      }
    });
  }

  // GET /api/dashboard/ports（212—247 只读视图）：池可读事实（隔离三态）＋观测聚合。
  function portsView({ now = clock(), eventPorts } = {}) {
    const { conflicts, exits, lastNodes, nodes, latest } = run;
    const candidateSet = new Set(sitePorts?.list('P') ?? candidates);
    const otherPorts = new Set([
      ...Object.keys(AUXILIARY_SOURCE_PORTS).map(Number), ...run.portNumbers(), ...history.keys(),
    ]);
    const hasActiveWork = repository.countActiveCrawlTasks() > 0;
    const sources = sitePorts?.sources();
    const routes = sources?.filter(site => site !== 'P').flatMap(source =>
      sitePorts.list(source).map(port => ({ port, source })));
    const byPort = routes && Map.groupBy(routes, route => route.port);
    const build = (port, source) => {
      const sharedRoute = byPort?.get(port)?.length > 1;
      const facts = run.select(port, sharedRoute ? source : undefined, now);
      const accountUid = candidateSet.has(port) ? isolationAccountUid(port) : null;
      const selection = sitePorts?.status(port);
      const exit = selection ? sitePorts.exit(port) : exits.get(port) ?? null;
      const shared = pool.exitSharedWithOtherAccount(port, accountUid);
      const queued = candidateSet.has(port)
        ? pool.queued?.(port)
        : source && sitePorts?.queued(source, port);
      const defaultProxy = Boolean(source && source !== 'P' && port > 0 &&
        (sitePorts ? sitePorts.isDefault?.(source, port) : AUXILIARY_SOURCE_PORTS[port] === source));
      const view = buildPortView({
        queued,
        port,
        ...facts,
        runStart,
        now,
        defaultProxy,
        direct: port === 0,
        exit: pendingExits.get(port)?.assigning ? null : exit,
        conflict: conflicts.has(port)
          ? {
              ip: conflicts.get(port).exit_ip,
              at: conflicts.get(port).ts,
              conflictWith: conflicts.get(port).detail?.conflictWith ?? null, // 239 冲突证据（被他口占用）
            }
          : null,
        isolation: selection && exit ? 'unique' : shared == null ? 'unknown' : shared ? 'shared' : 'unique',
        routingConfirmed: candidateSet.has(port) ? accountUid != null && shared === false : undefined,
        includeEvents: eventPorts == null || eventPorts.has(port),
        currentNode: pendingExits.get(port)?.assigning ? null : (nodes.get(port) ?? sitePorts?.node?.(port) ?? null),
        lastNode: lastNodes.get(port),
        hasActiveWork,
        lastRecordedAt: sharedRoute ? null : latest.get(port)?.ts ?? null,
        lastReliableWindow: sharedRoute ? null : history.get(port) ?? null,
      });
      const previous = sampledWindows.get(port);
      if (!sharedRoute && view.window.covered && (previous == null || now >= previous.window.asOf)) {
        sampledWindows.set(port, { rowId: previous?.rowId ?? facts.rows[0].id, window: portWindowSnapshot(now, view.window) });
      }
      return { ...view, source: AUXILIARY_SOURCE_PORTS[port] ?? null, selection };
    };
    return {
      asOf: now,
      // PT01=C / R-26：Pixiv 候选口独立分组，其他组含指定的 Y/D 端口及已有观测的其他出口。
      pixiv: [...candidateSet].sort((a, b) => a - b).map(port => build(port)),
      ...(sitePorts && { sources, draft: build(null) }),
      other: routes ? routes.map(({ port, source }) => ({ ...build(port, source), source }))
        : [...otherPorts].filter((p) => !candidateSet.has(p)).sort((a, b) => a - b).map(port => build(port)),
    };
  }

  // GET /api/dashboard/runtime（134/263/268 只读视图）：全局请求计数＋调度异常＋缓存健康。
  async function runtimeView({ now = clock() } = {}) {
    const taskStates = repository.countTasksByStatus(['queued', 'running', 'yielding', 'failed_retryable']);
    return buildRuntimeView({
      requests: run.requests(),
      runStart,
      now,
      taskStates,
      cover: coverStats?.(),
      cacheStats: await cacheStats(),
    });
  }

  return {
    record,
    taskRecorder,
    observeExits,
    portsView,
    runtimeView,
    checkpointLastReliableWindows,
  };
}
