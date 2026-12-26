// 端口观测纯聚合单测（B04 M3；seq 213/215/220/222/224/226—237/241/221/233/134 的口径唯一实现
// port-observer-query.js）。零 SQL、零出网、零时钟——now/runStart 全注入；行形状＝repository
// decodePortRow 直出（port/ts/kind/outcome/status/node_ref/exit_ip/verified/detail）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WINDOW_MS,
  runScoped,
  summarizeWindow,
  summarizeRun,
  deriveCooldown,
  classifySwitch,
  deriveFrequency,
  deriveStates,
  deriveStatus,
  deriveLast429,
  deriveThroughput,
  portEvents,
  buildPortView,
  buildRuntimeView,
} from '../../../src/server/crawl/port-observer-query.js';

const RUN_START = 1000000;
const NOW = 2000000;

// 行构造（kind='request' 缺省；detail 按需）。
function req(port, ts, outcome, detail = null, { status = null, kind = 'request', verified = 0, exitIp = null, nodeRef = null } = {}) {
  return { id: 0, port, ts, kind, outcome, status, node_ref: nodeRef, exit_ip: exitIp, verified, detail };
}

test('220/232 时间窗（PT09=C/PT15=A）：covered 判定、分类计数、在途与最近错误；未知不伪装 0', () => {
  const rows = [
    req(7911, NOW - 10, 'ok', null, { status: 200 }),
    req(7911, NOW - 20, '429', { retryAfter: '30' }, { status: 429 }),
    req(7911, NOW - 30, 'network_error', { error: 'network connection' }),
    req(7911, NOW - 5, 'pending'),
    req(7911, RUN_START - 100, 'ok', null, { status: 200 }), // 本运行之前的行不入窗
  ];
  const w = summarizeWindow(rows, { now: NOW, runStart: RUN_START });
  assert.equal(w.ok, 1);
  assert.equal(w.rateLimited, 1);
  assert.equal(w.networkError, 1);
  assert.equal(w.clientError, 0);
  assert.equal(w.inFlight, 1, 'pending 行＝在途证据');
  assert.equal(w.lastError.text, 'HTTP 429', 'lastError＝窗口内最近一条非 ok 行摘要');
  // runScoped 保持输入序（repository 倒序直出，不重排）。
  assert.deepEqual(runScoped(rows, RUN_START).map((r) => r.ts), [NOW - 10, NOW - 20, NOW - 30, NOW - 5]);
});

test('220/232 覆盖判定：本运行首条观测先于窗口起点才可证 0 请求；否则 0 不可证', () => {
  const covered = [
    req(7911, NOW - WINDOW_MS - 1000, 'ok', null, { status: 200 }),
    req(7911, NOW - 10, 'ok', null, { status: 200 }),
  ];
  assert.equal(summarizeWindow(covered, { now: NOW, runStart: RUN_START }).covered, true);
  const uncovered = [req(7911, NOW - 10, 'ok', null, { status: 200 })];
  assert.equal(summarizeWindow(uncovered, { now: NOW, runStart: RUN_START }).covered, false);
});

test('221/222 本次运行累计：重启前历史（ts<runStart）不并入（PT09=C 重启边界）', () => {
  const rows = [
    req(7911, NOW - 10, 'ok', null, { status: 200 }),
    req(7911, RUN_START - 5, 'ok', null, { status: 200 }), // 上次运行的行
    req(7911, RUN_START - 4, '4xx', null, { status: 404 }),
  ];
  const run = summarizeRun(rows, { runStart: RUN_START });
  assert.equal(run.ok, 1);
  assert.equal(run['4xx'], 0);
  assert.equal(run.last404At, null);
  const all = summarizeRun(rows, { runStart: 0 });
  assert.equal(all['4xx'], 1);
  assert.equal(all.last404At, RUN_START - 4);
});

test('222（PT08）冷却窗：末次 429＋Retry-After 推导；过期/无 Retry-After＝null', () => {
  const rows = [req(7911, NOW - 1000, '429', { retryAfter: '30' }, { status: 429 })];
  const cd = deriveCooldown(rows, { now: NOW, runStart: RUN_START });
  assert.equal(cd.until, NOW - 1000 + 30000);
  assert.equal(cd.remainingMs > 0, true);
  assert.equal(deriveCooldown([req(7911, NOW - 60000, '429', { retryAfter: '30' }, { status: 429 })], { now: NOW, runStart: RUN_START }), null, '冷却已过期');
  assert.equal(deriveCooldown([req(7911, NOW - 10, '429')], { now: NOW, runStart: RUN_START }), null, '无 Retry-After 不推算');
});

test('236（PT19=C）切换 L 级四级互斥：链证据分类；无链证据＝none（反例甲：不得凭选口结果出切换文案）', () => {
  const chain = 'chain-1';
  // L1 目标口：他口失败、本口 pending（路由已切换 · 待验证）
  const rowsL1 = [
    req(7911, 100, '429', { chainId: chain }, { status: 429 }),
    req(7911, 110, 'network_error', { chainId: chain }),
    req(7912, 120, 'pending', { chainId: chain }),
  ];
  assert.equal(classifySwitch(rowsL1, 7912, { runStart: 0 }).stage, 'switched-pending');
  assert.equal(classifySwitch(rowsL1, 7911, { runStart: 0 }).stage, 'none', '源口有后继行（他口 pending 非失败）→ 无源口判定亦无目标判定');
  // 源口判定：本口末行失败、且全链无任何他口行（切换决定后无请求证据）＝结果未知
  const rowsSrc = [
    req(7911, 100, '429', { chainId: chain }, { status: 429 }),
    req(7911, 110, 'network_error', { chainId: chain }),
  ];
  assert.equal(classifySwitch(rowsSrc, 7911, { runStart: 0 }).stage, 'unknown');
  // L2 目标口：本口末行 ok
  const rowsL2 = [
    req(7911, 100, '429', { chainId: chain }, { status: 429 }),
    req(7912, 120, 'pending', { chainId: chain }),
    req(7912, 130, 'ok', { chainId: chain }, { status: 200 }),
  ];
  const l2 = classifySwitch(rowsL2, 7912, { runStart: 0 });
  assert.equal(l2.stage, 'switched-ok');
  assert.equal(l2.port, 7912);
  // L2 反例乙口径在服务端只给链事实；节点验证文案由 labels 门控（nodeRef 缺失时 UI 不写已验证）。
  // L3 目标口：本口末行失败
  const rowsL3 = [
    req(7911, 100, '429', { chainId: chain }, { status: 429 }),
    req(7912, 120, 'ok', { chainId: chain }, { status: 200 }),
    req(7912, 130, '4xx', { chainId: chain }, { status: 404 }),
  ];
  assert.equal(classifySwitch(rowsL3, 7912, { runStart: 0 }).stage, 'switched-failed');
  // 无链证据＝none（只有无 chainId 的普通请求行不得出「路由已切换」）
  assert.equal(classifySwitch([req(7912, 100, 'ok', null, { status: 200 })], 7912, { runStart: 0 }).stage, 'none');
});

test('226/229/230（NH01/NH03/NH04）频率异常：违反 1.6s 最短间隔且有可处理工作才异常；恢复与清除', () => {
  const big = { kind: 'ajax', batchCount: 150 };
  const mk = (port, ts, outcome, detail = big) => req(port, ts, outcome, detail);
  const abnormal = [mk(7911, 1000, 'ok'), mk(7911, 2000, 'ok')];
  assert.deepEqual(deriveFrequency(abnormal, { runStart: 0, hasActiveWork: true }), {
    abnormal: true, recovered: false, cleared: false,
  });
  // NH04=B 清除时机：PortCard.vue 以 frequency.cleared 门控「已恢复」残留短句（合同读点）。
  assert.equal(deriveFrequency(abnormal, { runStart: 0, hasActiveWork: true }).cleared, false);
  assert.equal(deriveFrequency(abnormal, { runStart: 0, hasActiveWork: false }).abnormal, false);
  assert.equal(deriveFrequency([mk(7911, 1000, 'ok'), mk(7911, 3000, 'ok')], { runStart: 0, hasActiveWork: true }).abnormal, false);
  const recovered = [
    mk(7911, 1000, 'ok'), mk(7911, 2000, 'ok'),
    mk(7911, 2000 + 2000, 'ok'), // 合规间隔（2s）
    mk(7911, 2000 + 2000 + 100, 'ok', null, { status: 200 }),
  ];
  assert.deepEqual(deriveFrequency(recovered, { runStart: 0, hasActiveWork: true }), {
    abnormal: true, recovered: true, cleared: true,
  });
  assert.equal(deriveFrequency(recovered, { runStart: 0, hasActiveWork: true }).cleared, true);
});

test('227（NH01=C）双状态独立：节点通＋Pixiv 429 两态相异；网络错误两态同降；无观测＝未知', () => {
  const limited = [req(7911, NOW - 10, '429', null, { status: 429 })];
  // 227：两项独立状态各自附「最后可靠观测时间」＝该条真实请求行时间戳（E07）。
  assert.deepEqual(deriveStates(limited, { runStart: 0 }), {
    nodeState: 'reachable', pixivState: 'limited', observedAt: NOW - 10,
  });
  // PortCardStatus.vue 以 states.pixivState 独立判 Pixiv 访问可用性（合同读点）。
  assert.equal(deriveStates(limited, { runStart: 0 }).pixivState, 'limited');
  const down = [req(7911, NOW - 10, 'network_error')];
  assert.deepEqual(deriveStates(down, { runStart: 0 }), {
    nodeState: 'unreachable', pixivState: 'unreachable', observedAt: NOW - 10,
  });
  assert.deepEqual(deriveStates([], { runStart: 0 }), {
    nodeState: 'unknown', pixivState: 'unknown', observedAt: null,
  });
  assert.deepEqual(deriveStates([req(7911, RUN_START - 10, 'ok')], { runStart: RUN_START }).nodeState, 'unknown', '本运行无观测不凭历史成功推断');
  // E02：pending＝请求尚未取得结果，两个结论都无证据（不得当可达/异常）。
  // E07：pending 的开始时间不是观测结论，不得冒充「最后可靠观测」——无结论即 null。
  assert.deepEqual(deriveStates([req(7911, NOW - 10, 'pending')], { runStart: 0 }), {
    nodeState: 'unknown', pixivState: 'unknown', observedAt: null,
  });
  // E07 反例：最新在途但更早有结论 ⇒ 时间取最近一条**有结论**记录，不取在途开始时间。
  assert.deepEqual(
    deriveStates([req(7911, NOW - 5, 'pending'), req(7911, NOW - 60, 'ok', null, { status: 200 })], { runStart: 0 }),
    { nodeState: 'unknown', pixivState: 'unknown', observedAt: NOW - 60 },
  );
});

test('213 端口状态推导：冷却 > 运行中 > 空闲 > 待确认/无可信数据 > 未知；空闲 0 不是故障', () => {
  const base = { runStart: RUN_START, now: NOW };
  const zero = { covered: true, ok: 0, clientError: 0, serverError: 0, rateLimited: 0, networkError: 0 };
  const cooldown = deriveCooldown([req(7911, NOW - 100, '429', { retryAfter: '30' }, { status: 429 })], base);
  assert.equal(deriveStatus({ rows: [req(7911, NOW - 100, '429', { retryAfter: '30' }, { status: 429 })], cooldown, window: { ...zero, rateLimited: 1 }, exitRegistered: true, ...base }), 'cooldown');
  assert.equal(deriveStatus({ rows: [req(7911, NOW - 100, 'ok', null, { status: 200 })], cooldown: null, window: { ...zero, ok: 1 }, exitRegistered: true, ...base }), 'running');
  // 窗口覆盖且全 0 ⇒ 空闲（covered 可证 0 请求）
  assert.equal(deriveStatus({ rows: [req(7911, NOW - WINDOW_MS - 10, 'ok', null, { status: 200 })], cooldown: null, window: zero, exitRegistered: true, ...base }), 'idle');
  // 出口未登记（239 可验证不足）⇒ 待确认（pending），无论有无观测行
  assert.equal(deriveStatus({ rows: [req(7911, NOW - WINDOW_MS - 10, 'exit-check', null, { kind: 'exit-check', outcome: 'network_error' })], cooldown: null, window: { ...zero, covered: false }, exitRegistered: false, ...base }), 'pending');
  assert.equal(deriveStatus({ rows: [], cooldown: null, window: { ...zero, covered: false }, exitRegistered: false, ...base }), 'pending');
  // 出口已登记但本运行无任何观测 ⇒ 无可信数据；有观测但无定性证据 ⇒ 未知
  assert.equal(deriveStatus({ rows: [], cooldown: null, window: { ...zero, covered: false }, exitRegistered: true, ...base }), 'no-data');
  assert.equal(deriveStatus({ rows: [req(7911, NOW - 10, 'exit-check', null, { kind: 'exit-check', outcome: 'ok' })], cooldown: null, window: { ...zero, covered: false }, exitRegistered: true, ...base }), 'unknown');
});

test('234（PT17=B）429 恢复提示与切换结果四态：未恢复不冒充已恢复；四态如实', () => {
  const view = (rows) => deriveLast429({ port: 7911, rows, allRows: rows, runStart: 0 });
  // 未恢复：429 后无 ok ⇒ recovered=false（不得冠「已恢复」）
  const notRecovered = [req(7911, 100, '429', null, { status: 429 })];
  assert.deepEqual(view(notRecovered), { at: 100, recovered: false, switchResult: 'none' });
  // 未切换、等待后恢复
  const waited = [
    req(7911, 100, '429', null, { status: 429 }),
    req(7911, 300, 'ok', null, { status: 200 }),
  ];
  assert.deepEqual(view(waited), { at: 100, recovered: true, switchResult: 'none' });
  // 切换成功：同链他口失败、本口后续 ok
  const switched = [
    req(7911, 100, '429', { chainId: 'c1' }, { status: 429 }),
    req(7912, 120, 'ok', { chainId: 'c1' }, { status: 200 }),
    req(7911, 130, 'ok', { chainId: 'c1' }, { status: 200 }),
  ];
  assert.equal(view(switched).switchResult, 'switched');
  // 切换失败
  const failed = [
    req(7911, 100, '429', { chainId: 'c2' }, { status: 429 }),
    req(7912, 120, 'ok', { chainId: 'c2' }, { status: 200 }),
    req(7912, 130, '4xx', { chainId: 'c2' }, { status: 404 }),
    req(7911, 140, 'ok', { chainId: 'c2' }, { status: 200 }),
  ];
  assert.equal(view(failed).switchResult, 'failed');
  // 切换中/结果未知
  const pending = [
    req(7911, 100, '429', { chainId: 'c3' }, { status: 429 }),
    req(7912, 120, 'pending', { chainId: 'c3' }),
    req(7911, 130, 'ok', null, { status: 200 }),
  ];
  assert.equal(view(pending).switchResult, 'pending');
});

test('E01 429 恢复历史只取本口事实：他口 429 不得串入（allRows 仅用于跨口切换链）', () => {
  // 7911 出现 429 后恢复；7912 无任何 429 行——不得获得同一恢复历史。
  const rows7911 = [
    req(7911, 100, '429', { chainId: 'c9' }, { status: 429 }),
    req(7911, 200, 'ok', { chainId: 'c9' }, { status: 200 }),
  ];
  const rows7912 = [req(7912, 150, 'ok', { chainId: 'c9' }, { status: 200 })];
  const allRows = [...rows7911, ...rows7912];
  assert.deepEqual(
    deriveLast429({ port: 7912, rows: rows7912, allRows, runStart: 0 }),
    null,
    '7912 自身无 429 ⇒ 无恢复历史',
  );
  assert.equal(deriveLast429({ port: 7911, rows: rows7911, allRows, runStart: 0 }).recovered, true);
});

test('E04 恢复后再次异常：旧恢复点作废，当前异常不被历史恢复遮住', () => {
  const big = { kind: 'ajax', batchCount: 150 };
  const rows = [
    req(7911, 1000, 'ok', big), req(7911, 2000, 'ok', big), // 违规：间隔 1s
    req(7911, 4000, 'ok', big), // 合规恢复点
    req(7911, 6000, 'ok', big), // 合规
    req(7911, 6100, 'ok', big), // 再次违规 ⇒ 新的确证异常
  ];
  assert.deepEqual(deriveFrequency(rows, { runStart: 0, hasActiveWork: true }), {
    abnormal: true, recovered: false, cleared: false,
  });
});

test('E08 历史节点分支可达：本运行无节点证据但有历史节点 ⇒ nodeStale=true（不是 null）', () => {
  const history = [{ ...req(7911, 10, 'ok'), node_ref: 'safe-node-B' }];
  const v = buildPortView({
    port: 7911, rows: history, allRows: history, runStart: 100, now: 200,
    exit: null, conflict: null, isolation: 'unknown', lastNode: 'safe-node-B', hasActiveWork: false,
  });
  assert.equal(v.stale, true);
  assert.equal(v.nodeRef, 'safe-node-B');
  assert.equal(v.nodeStale, true, '最后已知节点（数据已过期）分支可达');
  // 本运行给出节点证据 ⇒ 当前节点，不过期
  const current = [{ ...req(7911, 150, 'ok'), node_ref: 'safe-node-C' }];
  const v2 = buildPortView({
    port: 7911, rows: current, allRows: current, runStart: 100, now: 200,
    exit: null, conflict: null, isolation: 'unknown', currentNode: 'safe-node-C', hasActiveWork: false,
  });
  assert.equal(v2.nodeRef, 'safe-node-C');
  assert.equal(v2.nodeStale, false);
});

test('221/233 详情事件列表：本次运行范围、倒序直出、类别与出口观测行同列', () => {
  const rows = [
    req(7911, NOW - 5, 'exit-check', null, { kind: 'exit-check', outcome: 'ok', verified: 1, exitIp: '203.0.113.10' }),
    req(7911, NOW - 10, 'ok', { kind: 'works' }, { status: 200 }),
    req(7911, RUN_START - 10, 'ok', null, { status: 200 }),
  ];
  const events = portEvents(rows, { runStart: RUN_START });
  assert.equal(events.length, 2, '本次运行范围（重启前历史不并入）');
  assert.deepEqual(events.map((e) => e.ts), [NOW - 5, NOW - 10], '倒序：最新在顶');
  assert.equal(events[0].kind, 'exit-check');
  assert.equal(events[0].verified, true);
  assert.equal(events[0].exitIp, '203.0.113.10');
  assert.equal(events[1].reqKind, 'works');
});

test('215（PT03=C）端口视图全集：不可证字段如实 null/未知；stale＝本运行无观测而有历史', () => {
  const historyOnly = [req(7911, RUN_START - 100, 'ok', null, { status: 200 })];
  const view = buildPortView({
    port: 7911,
    rows: historyOnly,
    allRows: historyOnly,
    runStart: RUN_START,
    now: NOW,
    exit: null,
    conflict: null,
    isolation: 'unknown',
    hasActiveWork: false,
  });
  assert.equal(view.port, 7911);
  assert.equal(view.stale, true, '本运行无观测但有历史＝数据已过期');
  assert.equal(view.lastUpdateAt, RUN_START - 100);
  assert.equal(view.exit, null);
  assert.equal(view.inflight, null, '无 pending 证据不代 0');
  assert.equal(view.queued, null, '池等待队列不可读：如实未知');
  assert.equal(view.nodeRef, null, '无节点映射事实源：常态 null（UI 门控「当前节点未知」）');
  assert.equal(view.states.nodeState, 'unknown');
  assert.equal(view.window.covered, false);
  assert.deepEqual(view.run.ok, 0);
  assert.deepEqual(view.switch.stage, 'none');
  assert.deepEqual(view.frequency, { abnormal: false, recovered: false, cleared: false });
  assert.ok(Array.isArray(view.events));
});

test('134/263/268 运行状态视图：请求计数＋调度状态＋缓存健康（封面域无采集＝null 如实未知）', () => {
  const view = buildRuntimeView({
    rows: [req(7911, NOW - 10, 'ok', null, { status: 200 })],
    runStart: RUN_START,
    now: NOW,
    taskStates: { queued: 1, running: 2, yielding: 0, failed_retryable: 3 },
    cacheStats: { entries: 7, unreadable: 1 },
  });
  assert.equal(view.asOf, NOW);
  assert.equal(view.requests.ok, 1);
  assert.deepEqual(view.scheduling, { queued: 1, running: 2, yielding: 0, failedRetryable: 3 });
  assert.equal(view.cache.cover, null, '封面缓存域未接入：无采集，不以 0 代');
  assert.deepEqual(view.cache.response, { entries: 7, unreadable: 1 });
});

test('5 分钟端口速率百分比：满窗按限速理论上限计算，未满窗或未知来源返回 null', () => {
  const full = deriveThroughput({ covered: true, ok: 180, clientError: 4, serverError: 0, rateLimited: 0, networkError: 5 }, 'SKEB');
  assert.deepEqual(full, { actual: 189, max: 200, intervalMs: 1500, percent: 94.5 });
  assert.equal(deriveThroughput({ covered: false, ok: 180 }, 'SKEB'), null);
  assert.equal(deriveThroughput({ covered: true, ok: 10 }, 'UNKNOWN_SITE'), null);
});
