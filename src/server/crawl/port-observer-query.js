// 端口观测聚合查询（B04 M3；方案 §8.6/§14.2：记录与聚合分文件——port-observer.js 持记录面
// 与 239 出口登记链，本文件持全部纯聚合：时间窗、状态推导、切换 L 级分类、频率异常证据、
// 端口视图与运行状态视图装配）。零 SQL、零出网、零时钟依赖（now 全部入参注入）；
// 数据输入＝repository 返回的 port_observation 行（detail 已解码）＋注入的池/凭据事实。
// 状态与文案口径：本文件只产出**状态键与数值**，一切中文短句由 web/dashboard/labels.js
// 唯一承载（§3.2-2），不得在此重复表示文案。
import { LIMITS } from '../platform/limits.js';

// PT09=C 锁定的近 5 分钟滚动窗口（唯一窗口常量表示；220「近5分钟」/232 覆盖判定共用）。
export const WINDOW_MS = 5 * 60 * 1000;

// 215/E13：HTTP 状态分类按真实状态码分段——4xx 与 5xx 是两个独立类别，服务端错误不得
// 计入 4xx（分类与成功/失败统计必须口径一致）。
const OUTCOME_CLASSES = ['ok', '4xx', '5xx', '429', 'network_error'];

function isRequestRow(row) {
  return row.kind === 'request';
}

// 切换证据中的「触发口失败」判定：429 与 4xx/5xx/网络错误同为切换触发结果（GM-196 限流退避
// 与故障自动切换都进入允许的节点切换流程）。
function isSwitchTriggerFailure(row) {
  return row.outcome === 'network_error' || row.outcome === '4xx'
    || row.outcome === '5xx' || row.outcome === '429';
}

function outcomeCount(rows, cls) {
  return rows.filter((r) => r.outcome === cls).length;
}

// 219/224（PT07/PT12）：本运行范围行——过期判定唯一口径＝本运行未对该端口产生任何观测，
// 所示数据为本运行开始前的事实，本记录源无法确认其当前性（不设统一超时秒数；
// 不凭空闲/无请求推断状态）。
export function runScoped(rows, runStart) {
  return rows.filter((r) => r.ts >= runStart);
}

function coversWindow(firstAt, since) {
  return firstAt != null && firstAt <= since;
}

export function reliableWindowBounds(collections) {
  const windows = new Map();
  for (const { port, firstAt, observedAt, checkpoint, collectionId } of collections) {
    if (windows.has(port)) continue;
    if (checkpoint != null && (observedAt == null || checkpoint.asOf >= observedAt)) {
      windows.set(port, { checkpoint });
    } else if (observedAt != null && coversWindow(firstAt, observedAt - WINDOW_MS)) {
      windows.set(port, { collectionId, firstAt, asOf: observedAt, since: observedAt - WINDOW_MS });
    }
  }
  return windows;
}

export function portWindowSnapshot(asOf, { ok, clientError, serverError, rateLimited, networkError }) {
  return { asOf, ok, clientError, serverError, rateLimited, networkError };
}

// 220/232 时间窗聚合（近 5 分钟）。covered＝本运行首条观测先于窗口起点——记录源自窗口起点
// 之前即在该口就位，窗口内经记录路径的任何请求都会落行，故 0 行可证「近5分钟0次抓取请求」
//（PT15）；否则无覆盖证据，0 不可证（显示未知/未采集，不伪装 0）。
export function summarizeWindow(rows, { now, runStart, firstAt }) {
  const scoped = runScoped(rows, runStart);
  const since = now - WINDOW_MS;
  const requests = scoped.filter((r) => r.ts >= since && isRequestRow(r));
  const coverageStart = firstAt ?? scoped.reduce((oldest, row) => Math.min(oldest ?? row.ts, row.ts), null);
  return {
    covered: coversWindow(coverageStart, since),
    ok: outcomeCount(requests, 'ok'),
    clientError: outcomeCount(requests, '4xx'),
    serverError: outcomeCount(requests, '5xx'),
    rateLimited: outcomeCount(requests, '429'),
    networkError: outcomeCount(requests, 'network_error'),
    inFlight: scoped.filter((r) => r.outcome === 'pending').length,
    // 246 一行摘要取窗口内最近一条非 ok 行的错误摘要（detail.error 已在写入侧脱敏）。
    lastError: pickLastError(requests),
  };
}

function pickLastError(requests) {
  for (const r of requests) {
    if (r.outcome === 'ok') continue;
    const error = r.detail?.error
      ?? (r.outcome === '429' ? 'HTTP 429' : r.status != null ? `HTTP ${r.status}` : null);
    if (error != null) return { text: error, at: r.ts };
  }
  return null;
}

// 本次运行累计（221 详情「本次运行」；134 运行状态全局计数）。
export function summarizeRun(rows, { runStart }) {
  const scoped = runScoped(rows, runStart).filter(isRequestRow);
  const summary = {};
  for (const cls of OUTCOME_CLASSES) summary[cls] = outcomeCount(scoped, cls);
  const last404 = scoped.filter((r) => r.outcome === '4xx' && r.status === 404).map((r) => r.ts);
  return {
    ...summary,
    last404At: last404.length > 0 ? Math.max(...last404) : null,
  };
}

// 222（PT08）冷却窗推据：末次 429 ＋ Retry-After（写入侧已采集，GM-196 同源数值）。
// 只显示观测记录可证的阶段；池内在途槽位/等待队列不可读（P10：不为之新增池读取面）。
export function deriveCooldown(rows, { now, runStart }) {
  const scoped = runScoped(rows, runStart).filter((r) => r.outcome === '429');
  if (scoped.length === 0) return null;
  const last = scoped[0]; // repository 倒序返回：首条即最新
  const retryAfterSec = Number(last.detail?.retryAfter);
  if (!Number.isFinite(retryAfterSec) || retryAfterSec <= 0) return null;
  const until = last.ts + retryAfterSec * 1000;
  if (until <= now) return null;
  return { until, remainingMs: until - now, at: last.ts };
}

// 236（PT19）/237（PT20）切换 L 级分类。四级互斥、按证据由弱到强（方案 §8.6）。
// chain 证据＝detail.chainId：一次 pool.run 请求链的逐次尝试行共享同一 chainId（记录面注入），
// 换口必然表现为同链跨端口行——这是本批唯一可得的路由生效证据（不得用 switchPort 返回值）。
// 对指定端口：
//   目标口（链内本口有请求行、且他口有失败行）——L1 本口末行 pending → 'switched-pending'
//     （「路由已切换 · 新节点请求待验证」）；L2 末行 ok → 'switched-ok'（无节点映射证据时
//     节点验证恒未知，不得写「新节点请求已验证」——反例乙）；L3 末行失败 → 'switched-failed'。
//   源口（链内本口失败行之后全链无任何后继行——切换已决定但无切换后请求证据）→ 'unknown'
//     （「切换结果未知/切换中」；反例甲：只有选口结果不得出现「路由已切换」
//     「新节点请求待验证」文案）。
//   无链证据 → 'none'。
export function indexPortChains(rows, runStart) {
  const chains = Map.groupBy(runScoped(rows, runStart), row => row.detail?.chainId);
  const byPort = new Map();
  for (const [chainId, chain] of chains) {
    if (chainId == null) continue;
    for (const port of new Set(chain.map(row => row.port))) {
      if (!byPort.has(port)) byPort.set(port, []);
      byPort.get(port).push(chain);
    }
  }
  return byPort;
}

export function classifySwitch(rows, port, { runStart, chains = indexPortChains(rows, runStart) }) {
  for (const chainRows of chains.get(port) ?? []) {
    const mine = chainRows.filter((r) => r.port === port);
    const others = chainRows.filter((r) => r.port !== port);
    const othersFailed = others.some(isSwitchTriggerFailure);
    if (mine.length > 0 && othersFailed) {
      const last = mine[mine.length - 1];
      if (last.outcome === 'pending') return { stage: 'switched-pending' };
      if (last.outcome === 'ok') return { stage: 'switched-ok', port: last.port, at: last.ts };
      return { stage: 'switched-failed', port: last.port, at: last.ts };
    }
    // 源口判定：本口末行为失败、且全链在本口失败行之后无任何行（切换决定后无请求证据）。
    const lastMine = mine[mine.length - 1];
    const mineFailed = lastMine != null && isSwitchTriggerFailure(lastMine);
    if (mineFailed && others.length === 0) {
      const lastTs = Math.max(...chainRows.map((r) => r.ts));
      if (lastMine.ts >= lastTs) return { stage: 'unknown' };
    }
  }
  return { stage: 'none' };
}

// 226(2)/229/230（NH01/NH03/NH04）抓取频率异常证据：仅当有可靠证据确认「在当前规则下」
// 启动频率异常——同口连续 Ajax 违反最短启动间隔，且存在可处理工作。
// 恢复：异常后出现合规间隔的 Ajax 行 → recovered；其后下一条真实正常
// 结果（ok 行）到达 → cleared（NH04=B 临时「已恢复」标记移除时机）。
// 230「如果再次确认异常则真实状态优先」：恢复后再次出现间隔违规＝新的确证异常，
// 旧恢复点作废（recovered 归 false），不得用历史恢复状态遮住当前异常。
export function deriveFrequency(rows, { runStart, hasActiveWork }) {
  const scoped = runScoped(rows, runStart)
    .filter((row) => row.kind === 'request' && row.detail?.kind === 'ajax')
    .sort((a, b) => a.ts - b.ts);
  const minInterval = LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS;
  let abnormalAt = null;
  let recoveredAt = null;
  for (let i = 1; i < scoped.length; i += 1) {
    const gap = scoped[i].ts - scoped[i - 1].ts;
    if (gap < minInterval) {
      abnormalAt = scoped[i].ts;
      recoveredAt = null; // 再次确证异常：真实状态优先，旧恢复点作废
    } else if (abnormalAt != null && recoveredAt == null) {
      recoveredAt = scoped[i].ts;
    }
  }
  if (abnormalAt == null || !hasActiveWork) return { abnormal: false, recovered: false, cleared: false };
  // NH04=B 清除时机：恢复点之后任意一条真实正常抓取结果（ok 请求行，不限慢批）到达即移除。
  const okAfterRecovery = runScoped(rows, runStart).some(
    (r) => isRequestRow(r) && r.outcome === 'ok' && recoveredAt != null && r.ts > recoveredAt,
  );
  return { abnormal: true, recovered: recoveredAt != null, cleared: okAfterRecovery };
}

// 227（NH01）双状态：节点连通性与 Pixiv 访问可用性相互独立——任何真实 HTTP 交互（含 429/4xx）
// 都证明「出口线路可达」；Pixiv 访问状态由最近一次请求结果单独判。仅用已有观测，不凭历史
// 成功、端口空闲、无请求或配置存在推断当前健康（无证据＝unknown）。
// E02：pending＝请求尚未取得结果，两个结论都无证据 → 均 unknown（不得把在途当可达/异常）。
// E07：227 的「最后可靠观测时间」只取**已有结论**的记录（ok/4xx/5xx/429/network_error）；
// pending 尚未取得结果，其开始时间不是观测结论，不得冒充最后可靠观测——仅当本运行全部
// 请求行都在途时 observedAt=null（前端走未知呈现），不倒退取更早的结论行以外的时间。
export function deriveStates(rows, { runStart }) {
  const scoped = runScoped(rows, runStart);
  const latest = scoped.find(isRequestRow); // repository 倒序：首条即最新
  const concluded = scoped.find((r) => isRequestRow(r) && r.outcome !== 'pending');
  const observedAt = concluded?.ts ?? null;
  if (latest == null) return { nodeState: 'unknown', pixivState: 'unknown', observedAt };
  if (latest.outcome === 'pending') {
    return { nodeState: 'unknown', pixivState: 'unknown', observedAt };
  }
  if (latest.outcome === 'network_error') {
    return { nodeState: 'unreachable', pixivState: 'unreachable', observedAt };
  }
  return {
    nodeState: 'reachable',
    pixivState: latest.outcome === 'ok' ? 'ok' : latest.outcome === '429' ? 'limited' : 'error',
    observedAt,
  };
}

// 213 端口状态推导（唯一口径；labels.js 承载文案）。优先级：冷却 > 运行中 > 空闲 >
// 待确认 > 无可信数据 > 未知。待确认＝出口未登记（239 可验证不足，既有资格链判整口待确认
// 并暂停）；无可信数据＝本运行无任何观测；未知＝有观测但无定性证据。历史数据（本运行无
// 观测）不声称运行中/空闲——随 stale 标记如实显示（219(3) 不得因缺观测断言故障/关闭）。
export function deriveStatus({ rows, runStart, now, exitRegistered, routingConfirmed, cooldown, window }) {
  if (routingConfirmed === false) return 'pending';
  if (cooldown != null) return 'cooldown';
  const scoped = runScoped(rows, runStart);
  if (scoped.some((r) => isRequestRow(r) && r.ts >= now - WINDOW_MS && r.outcome !== 'pending')) {
    return 'running';
  }
  if (window.covered && window.ok + window.clientError + window.serverError
    + window.rateLimited + window.networkError === 0) {
    return 'idle';
  }
  if (!exitRegistered) return 'pending'; // 239 可验证不足＝待确认
  if (scoped.length === 0) return 'no-data';
  return 'unknown';
}

// 234（PT17=B）：仅可信证据确认 429 受限恢复后，主卡方可显示「已恢复 · 最近出现429」并附
// 本次 429 自动处理的节点切换结果四态：switched（切换成功）/ none（未切换、等待后恢复）/
// failed（切换失败）/ pending（切换中/结果未知）。切换证据与 classifySwitch 同源（chainId）：
// 同链内 429 之后出现的他口行＝路由已转移；结果＝他口末行的真实 outcome（按发生时序）。
// E01：429 与恢复必须是**本口**事实——rows 只含本口行；切换链仍需跨口证据，故 allRows 另传。
export function deriveLast429({ port, rows, allRows, runStart }) {
  const scoped = runScoped(rows, runStart).filter((r) => r.outcome === '429');
  if (scoped.length === 0) return null;
  const last429 = scoped[0];
  const okAfter = runScoped(rows, runStart).filter(
    (r) => isRequestRow(r) && r.outcome === 'ok' && r.ts > last429.ts,
  );
  const recovered = okAfter.length > 0;
  const chainId = last429.detail?.chainId ?? null;
  const chainRows = chainId == null
    ? []
    : runScoped(allRows, runStart).filter((r) => r.detail?.chainId === chainId);
  // 切换证据＝同链内 429 之后的他口行（发生时序取末行判结果；链行输入为倒序，升序重排）。
  const others = chainRows
    .filter((r) => r.port !== port && r.ts > last429.ts)
    .sort((a, b) => a.ts - b.ts);
  let switchResult = 'none';
  if (others.length > 0) {
    const last = others[others.length - 1];
    if (last.outcome === 'pending') switchResult = 'pending';
    else if (last.outcome === 'ok') switchResult = 'switched';
    else switchResult = 'failed';
  }
  return { at: last429.ts, recovered, switchResult };
}

// 221/233 详情事件列表装配（本次运行已真实记录的请求/错误/出口观测行；倒序＝repository
// 倒序输入直出，最新在顶）。E03：不再按条数截断——「已记录且可读取」的本运行事件全部可查，
// 内部滚动由 UI 承载；持久记录仍在 sqlite，非永久日志承诺，不追溯补造未采集事件。
// 222(3) 出口/映射变更时间线：kind='exit-check' 行（verified/exitIp/conflictWith）与请求行同列，
// 事件类别由 kind 字段区分。
export function portEvents(rows, { runStart }) {
  return runScoped(rows, runStart)
    .map((r) => ({
      ts: r.ts,
      kind: r.kind,
      reqKind: r.detail?.kind ?? null,
      source: r.detail?.source, phase: r.detail?.phase, variant: r.detail?.variant, elapsedMs: r.detail?.elapsedMs,
      category: r.detail?.category ?? null,
      outcome: r.outcome,
      status: r.status,
      error: r.detail?.error ?? null,
      conflictWith: r.detail?.conflictWith ?? null,
      verified: r.verified === 1,
      exitIp: r.exit_ip ?? null,
      nodeRef: r.node_ref ?? null,
    }));
}

// 单端口视图装配（215 首层字段全集；不可证字段如实 null，UI 显示未知/无采集，不代 0）。
// rows＝该端口可见观测行（倒序；含本运行行与一条本运行前最近行，用于 219 过期呈现）；
// allRows＝全端口观测行（切换链跨端口判定用）。
export function buildPortView({
  port, rows, allRows, chains, runStart, now, exit, conflict, isolation, routingConfirmed, currentNode, lastNode, hasActiveWork,
  lastRecordedAt = null, lastReliableWindow = null, includeEvents = true, queued = null,
}) {
  const window = summarizeWindow(rows, { now, runStart });
  const cooldown = deriveCooldown(rows, { now, runStart });
  const run = summarizeRun(rows, { runStart });
  const states = deriveStates(rows, { runStart });
  const scoped = runScoped(rows, runStart);
  // 215：请求类型＝最近一条请求行的真实任务类别（无请求证据＝null，UI 显示未知）。
  const latestRequest = scoped.find(isRequestRow) ?? null;
  let samples = 0;
  let elapsed = 0;
  let maxMs = 0;
  for (const row of scoped) {
    const duration = row.detail?.elapsedMs;
    if (!isRequestRow(row) || !Number.isFinite(duration)) continue;
    samples++;
    elapsed += duration;
    maxMs = Math.max(maxMs, duration);
  }
  const lastUpdateAt = rows.reduce((latest, row) => Math.max(latest ?? row.ts, row.ts), lastRecordedAt);
  return {
    port,
    status: deriveStatus({ rows, runStart, now, exitRegistered: exit != null, routingConfirmed, cooldown, window }),
    stale: scoped.length === 0 && lastUpdateAt != null,
    lastUpdateAt,
    // 235 代理入口与出口 IP 另列（两者是真实事实，不参与节点身份判定）。
    entryPort: port,
    exit,
    exitConflict: conflict,
    isolation, // 'unique' | 'shared' | 'unknown'（池 exitSharedWithOtherAccount 三态原样）
    nodeRef: currentNode ?? lastNode ?? null,
    nodeStale: lastNode != null && currentNode == null,
    requestKind: latestRequest?.detail?.kind ?? null,
    inflight: window.inFlight > 0 ? window.inFlight : null, // 无 pending 证据不代 0
    queued,
    latency: samples ? { averageMs: Math.round(elapsed / samples), maxMs } : null,
    window,
    lastReliableWindow,
    run,
    cooldown,
    last429: deriveLast429({ port, rows, allRows, runStart }),
    switch: classifySwitch(allRows, port, { runStart, chains }),
    frequency: deriveFrequency(rows, { runStart, hasActiveWork }),
    states,
    events: includeEvents ? portEvents(rows, { runStart }) : [], // 221/233 详情事件列表（本次运行，倒序）
  };
}

// 134/263/268 运行状态视图装配（全局口径；调度异常计数来自 crawl_task 真实行）。
export function buildRuntimeView({ rows, runStart, now, taskStates, cacheStats, cover = null }) {
  return {
    asOf: now,
    requests: summarizeRun(rows, { runStart }),
    scheduling: {
      queued: taskStates.queued,
      running: taskStates.running,
      yielding: taskStates.yielding,
      failedRetryable: taskStates.failed_retryable,
    },
    cache: {
      cover,
      // 263：Pixiv P AJAX 响应缓存健康摘要（cache-governor 唯一治理者的只读统计面）。
      response: cacheStats,
    },
  };
}
