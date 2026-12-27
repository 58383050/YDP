// B04 M3 端口卡状态与观测呈现的确定性载荷（§14.3：e2e 只验结构与口径，不绑真实观测数值）。
// 形状逐字段对齐 src/server/crawl/port-observer-query.js:264 buildPortView 的输出。
// 唯一事实源仍是服务端只读投影；本文件只替换传输层，不改产品逻辑。
const NOW = 1700000000000;
// 246：主卡摘要单行截断、详情保留完整原文——同一段长错误在两处呈现不同粒度。
export const LONG_ERROR = 'upstream 503 after 3 retries: proxy handshake timeout while connecting to node-B (trace 4f2a9c)';

export function portView(port, patch = {}) {
  return {
    port,
    status: 'running',
    stale: false,
    lastUpdateAt: NOW - 60000,
    exit: { ip: `203.0.114.${port - 7900}` },
    exitConflict: null,
    isolation: 'unique',
    nodeRef: null,
    nodeStale: false,
    requestKind: 'ajax',
    inflight: null,
    queued: null,
    window: {
      covered: true, ok: 3, clientError: 0, serverError: 0,
      rateLimited: 0, networkError: 0, inFlight: 0, lastError: null,
    },
    throughput: null,
    run: { ok: 3, '4xx': 0, '5xx': 0, '429': 0, network_error: 0, pending: 0 },
    cooldown: null,
    last429: null,
    switch: { stage: 'none', port: null },
    frequency: { abnormal: false, recovered: false, cleared: false },
    states: { nodeState: 'reachable', pixivState: 'ok', observedAt: NOW - 60000 },
    events: [],
    ...patch,
  };
}

const PORTS = [
  // 7911：本口 429 后恢复并切换成功（234）；其余端口不得借用本口事实。
  portView(7911, {
    queued: 4, latency: { averageMs: 50, maxMs: 80 },
    throughput: { actual: 161, max: 187, intervalMs: 1600, percent: 86.1 },
    last429: { at: NOW - 120000, recovered: true, switchResult: 'switched' },
    switch: { stage: 'switched-ok', port: 7912 },
    events: [
      { ts: NOW - 30000, kind: 'request', reqKind: 'ajax', outcome: 'ok', status: 200 },
      { ts: NOW - 120000, kind: 'request', reqKind: 'ajax', outcome: '429', status: 429 },
    ],
  }),
  portView(7912),
  // 7913：本运行无观测、只有本运行前证据 → 过期＋最后已知节点（235 历史分支可达）。
  portView(7913, {
    status: 'no-data', stale: true, nodeRef: 'node-B', nodeStale: true,
    requestKind: null,
    window: { covered: false, ok: 0, clientError: 0, serverError: 0, rateLimited: 0, networkError: 0, inFlight: 0, lastError: null },
  }),
  // 7914：频率异常（未恢复）→ 主卡标异常。
  portView(7914, { frequency: { abnormal: true, recovered: false, cleared: false } }),
  // 7915：频率异常已恢复 → 主卡临时「已恢复」。
  portView(7915, { frequency: { abnormal: true, recovered: true, cleared: false } }),
  // 7916：无任何观测证据 → 双事实未知、最后可靠观测未知、无最后更新时间。
  portView(7916, {
    status: 'unknown', lastUpdateAt: null, requestKind: null,
    window: { covered: false, ok: 0, clientError: 0, serverError: 0, rateLimited: 0, networkError: 0, inFlight: 0, lastError: null },
    states: { nodeState: 'unknown', pixivState: 'unknown', observedAt: null },
  }),
  // 7917：HTTP 5xx 单独成类（窗口/运行累计/筛选三处一致）。
  portView(7917, {
    window: { covered: true, ok: 1, clientError: 0, serverError: 1, rateLimited: 0, networkError: 0, inFlight: 0, lastError: { text: 'HTTP 503' } },
    run: { ok: 1, '4xx': 0, '5xx': 1, '429': 0, network_error: 0, pending: 0 },
    events: [
      { ts: NOW - 20000, kind: 'request', reqKind: 'works', outcome: 'ok', status: 200 },
      { ts: NOW - 40000, kind: 'request', reqKind: 'works', outcome: '5xx', status: 503 },
    ],
  }),
  // 7918：冷却中＋长错误摘要（246：主卡单行截断、详情完整原文）。
  portView(7918, {
    status: 'cooldown', cooldown: { remainingMs: 65000 },
    window: { covered: true, ok: 2, clientError: 0, serverError: 0, rateLimited: 1, networkError: 0, inFlight: 0, lastError: { text: LONG_ERROR } },
    run: { ok: 2, '4xx': 0, '5xx': 0, '429': 1, network_error: 0, pending: 0 },
    events: [
      { ts: NOW - 10000, kind: 'request', reqKind: 'ajax', outcome: '429', status: 429, error: LONG_ERROR },
    ],
  }),
];

export async function installPortRoutes(page) {
  await page.route('**/api/dashboard/ports', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ pixiv: PORTS, other: [] }),
  }));
}
