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
import { parseExitIp } from '../platform/exit-ip.js';
import { randomUUID } from 'node:crypto';
import { LIMITS } from '../platform/limits.js';
import { AUXILIARY_SOURCE_PORTS } from '../platform/egress-ports.js';
import { setTimeout as wait } from 'node:timers/promises';
import { httpGet, retirePortAgent } from '../platform/http-get.js';
import { nodeIsolationOf } from '../platform/port-qualification.js';
import { isLineFault } from '../platform/network-health.js';
import {
  buildPortView,
  buildRuntimeView,
  portWindowSnapshot,
  reliableWindowBounds,
  summarizeWindow,
} from './port-observer-query.js';

const EXIT_CHECK_KIND = 'exit-check';

export function createPortObserver({
  repository,
  pool,
  clock = () => Date.now(),
  echoUrl, // 公网出口回显端点（组合根注入；测试注入本地假回显，§11 P8）
  publish = () => {}, // SSE crawl-changed 发布回调（组合根注入；观测事实变更提示）
  isolationAccountUid = () => null, // 隔离比对账号（组合根注入：授权身份 uid）
  cacheStats = () => ({ entries: 0, unreadable: 0 }), // 263 缓存健康读面（组合根注入 cache-governor 只读统计）
  candidates = LIMITS.PORT_CANDIDATES, // 候选口（缺省＝既有导出常量）
  readNode = async () => null,
  preferNodes,
  runStart = clock(), // 本运行起点（219/224 过期判定、220/221「本次运行」口径的唯一边界）
  probe = httpGet, // 出网通道（唯一出网点缺省；集成测试注入同签名通道把候选口映射到本地假代理线——
                   // 真机候选口已被本地代理客户端常驻占用，测试不与其抢绑定；egress 形态不变）
}) {
  const collectionId = randomUUID();
  const observationDetail = (detail) => ({ ...detail, collectionId });
  // Older collections are fixed for this run. At most one five-minute slice per covered port is read.
  const history = new Map([...reliableWindowBounds(repository.portObservationCollections())].map(([port, bounds]) => {
    if (bounds.checkpoint != null) return [port, bounds.checkpoint];
    const { collectionId: oldCollection, since, firstAt, asOf } = bounds;
    const rows = repository.listPortObservations({ port, collectionId: oldCollection, since, until: asOf, limit: null });
    const window = summarizeWindow(rows, {
      now: asOf, runStart: since, firstAt,
    });
    return [port, portWindowSnapshot(asOf, window)];
  }));
  // @state-holder port-window-samples — latest proven GET projection per port, flushed by orderly exit.
  const sampledWindows = new Map();
  // @state-holder port-exit-observations — only the latest in-flight observation can register an exit per port.
  const pendingExits = new Map();
  // ---- 记录面（唯一写者＝repository）----

  // 追加一条观测（kind: 'request' | 'exit-check'；outcome: pending/ok/4xx/429/network_error）。
  // 发布 crawl-changed（载荷＝变了什么提示，不推全量；§5.2 单事件类，前端重取对应 GET）。
  function record(entry) {
    const id = repository.appendPortObservation({
      port: entry.port,
      ts: entry.ts ?? clock(),
      kind: entry.kind,
      outcome: entry.outcome,
      status: entry.status ?? null,
      nodeRef: entry.nodeRef ?? null,
      exitIp: entry.exitIp ?? null,
      verified: entry.verified ?? 0,
      detail: observationDetail(entry.detail),
    });
    publish({ kind: 'port-observation', port: entry.port });
    return id;
  }

  // 236 L1→L2/L3：pending 行翻转最终结果（同一观测的完成步；226 一行错误摘要在此脱敏收口——
  // 写入侧只存去敏摘要，不含 Cookie/代理认证/令牌/完整代理 URL，246 断言对象）。
  function completeObservation(id, patch) {
    const updated = repository.completePortObservation(id, {
      outcome: patch.outcome,
      status: patch.status ?? null,
      detail: observationDetail(patch.detail),
    });
    if (updated != null) publish({ kind: 'port-observation', port: updated.port });
    return updated;
  }

  // 请求链记录器：组合根注入 refresh/backfill（§3.3 可选记录回调，不改其判定与退避分支）。
  // attempt(port) 在请求发出时落 pending 行（在途证据＋L1 待判定态）；
  // done(token, res) 在 HTTP 层拿到真实结果时翻转，保留 status、errorKind 和响应头。
  function taskRecorder(task) {
    const chainId = `chain-${clock()}-${Math.random().toString(36).slice(2, 8)}`;
    return {
      attempt(port) {
        return record({
          port,
          kind: 'request',
          outcome: 'pending',
          detail: { chainId, kind: task?.kind ?? null, category: task?.category ?? null, batchCount: task?.batchCount ?? null },
        });
      },
      done(token, res) {
        if (token == null) return;
        const outcome = res == null ? 'network_error' : mapOutcome(res);
        completeObservation(token, {
          outcome,
          status: res?.status ?? null,
          detail: {
            chainId,
            kind: task?.kind ?? null,
            category: task?.category ?? null,
            batchCount: task?.batchCount ?? null,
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
    if (res?.status == null) return 'network_error';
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

  // 最近一次成功出口观测及时间，用于端口视图。
  function observedExits() {
    const map = new Map();
    for (const row of repository.latestVerifiedExitPerPort(collectionId)) {
      map.set(row.port, { ip: row.exit_ip, at: row.ts });
    }
    return map;
  }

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
  function decideExitRegistration(port, { res, nodeRef }) {
    const ip = res.ok && res.status === 200 && !res.wrongEndpoint ? parseExitIp(res.body) : null;
    if (ip == null) {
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
    pool.setExitMapping(port, ip);
    record({ port, kind: EXIT_CHECK_KIND, outcome: 'ok', exitIp: ip, verified: 1, nodeRef });
    return { port, registered: true, ip };
  }

  // 逐候选口观测：并行探测（每口独立出网，最慢口决定窗口）＋按候选口序串行裁决登记。
  // 并行完成序不得影响登记/冲突判定（seq 239 同 IP 占用判定的确定性）。
  // 返回逐口结果（断言载体：登记/冲突/失败三类样本）。
  async function observeExits(port, signal) {
    const targets = port === undefined ? candidates : [port];
    const observation = { assigning: false };
    const isCurrent = target => !signal?.aborted && pendingExits.get(target) === observation;
    for (const target of targets) pendingExits.set(target, observation);
    const [fixed] = candidates;
    const verified = new Map();
    function pause() {
      observation.assigning = true;
      for (const target of targets) {
        if (isCurrent(target)) pool.setExitMapping(target, null);
      }
    }
    async function sample(target) {
      const before = await readNode(target) ?? await readNode(target);
      const res = await probeOneExit(target);
      const after = before == null ? null : await readNode(target);
      return { res, nodeRef: before === after ? after : null };
    }
    async function verify(target, expected) {
      const result = await sample(target);
      const { res, nodeRef } = result;
      if (!isCurrent(target) || expected.nodeRef !== nodeRef || !res.ok || res.status !== 200 ||
          res.wrongEndpoint || parseExitIp(res.body) !== expected.ip) return false;
      verified.set(target, result);
      return true;
    }
    let plan;
    let verifyCurrent = false;
    let unavailable = 'no_unique_candidate';
    if (port === undefined && preferNodes) {
      // 固定口决定整个候选池的排重。仅线路中断时在原口重新取证一次。
      let echo = await probeOneExit(fixed);
      if (isLineFault(echo.errorKind) && isCurrent(fixed)) echo = await probeOneExit(fixed);
      const reservedIp = echo.ok && echo.status === 200 && !echo.wrongEndpoint ? parseExitIp(echo.body) : null;
      if (!reservedIp) unavailable = 'fixed_exit_unverified';
      plan = await preferNodes({
        reservedIp, echoUrl, probe, verify, signal,
        isCurrent: target => isCurrent(target) && !pool.hasInFlight(target),
        async beforeAssign() {
          pause();
          const until = Date.now() + 8000;
          while (!signal?.aborted && targets.some(pool.hasInFlight) && Date.now() < until) await wait(50);
          for (const target of targets) {
            if (isCurrent(target)) retirePortAgent(target);
          }
        },
      }).catch(() => {
        verifyCurrent = !observation.assigning && Boolean(reservedIp);
        unavailable = 'controller_unavailable';
        return new Map();
      });
    }
    if (!observation.assigning) pause();
    const probes = await Promise.all(targets.map(async target => {
      if (!isCurrent(target)) return;
      if (!plan || target === fixed || unavailable === 'fixed_exit_unverified') return sample(target);
      if (verifyCurrent && !pool.hasInFlight(target)) {
        const current = await sample(target);
        if (current.nodeRef) return current;
      }
      const expected = plan.get(target);
      if (!expected) return { res: { ok: false, errorKind: unavailable }, nodeRef: null };
      if (verified.has(target)) {
        if (await readNode(target) === expected.nodeRef) return verified.get(target);
      } else if (await verify(target, expected)) return verified.get(target);
      if (isCurrent(target)) await expected.rollback().catch(() => {});
      return { res: { ok: false, errorKind: 'selection_unverified' }, nodeRef: null };
    }));
    if (signal?.aborted) return [];
    const results = targets.flatMap((target, i) => {
      if (pendingExits.get(target) !== observation) return [];
      pendingExits.delete(target);
      return [decideExitRegistration(target, probes[i])];
    });
    const refs = nodeRefs();
    for (const candidate of refs.keys()) {
      if (nodeIsolationOf(candidate, refs) === false) pool.setQualification(candidate, {});
    }
    publish({ kind: 'exit-observation' });
    return results;
  }

  function observedNodeRefs() {
    const refs = repository.latestNodeRefPerPort({ since: runStart, collectionId });
    for (const [port, current] of pendingExits) if (current.assigning) refs.delete(port);
    return refs;
  }

  function comparableNodeRefs(refs) {
    return new Map([...refs].filter(([port]) => {
      const accountUid = isolationAccountUid(port);
      return accountUid != null && pool.exitSharedWithOtherAccount(port, accountUid) != null;
    }));
  }

  function nodeRefs() {
    return comparableNodeRefs(observedNodeRefs());
  }

  // ---- 只读视图（跨域消费面；S04 经 GET /api/dashboard/* 读取）----

  // The current collection is an identity boundary, even if a previous wall clock was ahead.
  function loadRows() {
    return repository.listPortObservations({ since: runStart, collectionId, limit: null });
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
  function portsView({ now = clock() } = {}) {
    const allRows = loadRows();
    const latestBefore = repository.latestObservationPerPort();
    const exits = observedExits();
    const currentNodes = observedNodeRefs();
    const comparableNodes = comparableNodeRefs(currentNodes);
    const lastNodes = repository.latestNodeRefPerPort();
    const conflicts = new Map(repository.latestConflictPerPort(collectionId).map((r) => [r.port, r]));
    const candidateSet = new Set(candidates);
    const otherPorts = new Set([
      ...Object.keys(AUXILIARY_SOURCE_PORTS).map(Number), ...allRows.map((row) => row.port), ...history.keys(),
    ]);
    const hasActiveWork = repository.countActiveCrawlTasks() > 0;
    const build = (port) => {
      const rows = allRows.filter((r) => r.port === port);
      const shared = pool.exitSharedWithOtherAccount(port, isolationAccountUid(port));
      const view = buildPortView({
        port,
        rows,
        allRows,
        runStart,
        now,
        exit: pendingExits.get(port)?.assigning ? null : (exits.get(port) ?? null),
        conflict: conflicts.has(port)
          ? {
              ip: conflicts.get(port).exit_ip,
              at: conflicts.get(port).ts,
              conflictWith: conflicts.get(port).detail?.conflictWith ?? null, // 239 冲突证据（被他口占用）
            }
          : null,
        isolation: shared == null ? 'unknown' : shared ? 'shared' : 'unique',
        routingConfirmed: candidateSet.has(port) ? shared === false && nodeIsolationOf(port, comparableNodes) === true : undefined,
        currentNode: currentNodes.get(port),
        lastNode: lastNodes.get(port),
        hasActiveWork,
        lastRecordedAt: latestBefore.get(port)?.ts ?? null,
        lastReliableWindow: history.get(port) ?? null,
      });
      const previous = sampledWindows.get(port);
      if (view.window.covered && (previous == null || now >= previous.window.asOf)) {
        sampledWindows.set(port, { rowId: previous?.rowId ?? rows[0].id, window: portWindowSnapshot(now, view.window) });
      }
      return { ...view, source: AUXILIARY_SOURCE_PORTS[port] ?? null };
    };
    return {
      asOf: now,
      // PT01=C / R-26：Pixiv 候选口独立分组，其他组含指定的 Y/D 端口及已有观测的其他出口。
      pixiv: [...candidateSet].sort((a, b) => a - b).map(build),
      other: [...otherPorts].filter((p) => !candidateSet.has(p)).sort((a, b) => a - b).map(build),
    };
  }

  // GET /api/dashboard/runtime（134/263/268 只读视图）：全局请求计数＋调度异常＋缓存健康。
  function runtimeView({ now = clock() } = {}) {
    const rows = loadRows();
    const taskStates = repository.countTasksByStatus(['queued', 'running', 'yielding', 'failed_retryable']);
    return buildRuntimeView({
      rows,
      runStart,
      now,
      taskStates,
      cacheStats: cacheStats(),
    });
  }

  return {
    record,
    taskRecorder,
    observeExits,
    nodeRefs,
    portsView,
    runtimeView,
    checkpointLastReliableWindows,
  };
}
