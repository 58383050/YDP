// B04 M4 任务内页 e2e 确定性载荷（§14.3：e2e 只验结构与终态，数值不绑真实观测）。
// 同源 webServer（node src/server/main.js）不改 DB；只以 page.route 拦截三处 S04 只读出口，
// 返回与 task-view.js 投影同形的固定载荷。非拦截请求（文档/静态/SSE/artist-panel）走真实服务。
// 唯一事实源：载荷形状逐字段对齐 src/server/crawl/task-view.js:35/:164。
const NOW = 1700000000000;
const HOUR = 60 * 60 * 1000;

function row({ id, artistId, artistName, roundId, status, recentCompleted, cardCount }) {
  return {
    id, artistId, artistName, roundId, status,
    tier: 'standard', scope: 'artist', failCount: 0,
    pagesCompleted: null, cardCount,
    createdAt: NOW - 10 * HOUR, updatedAt: NOW - HOUR,
    completedAt: status === 'done' ? NOW - HOUR : null,
    progress: null, recentCompleted,
  };
}

// 默认集合＝需关注（running/queued）＋ 滚动 24h 最近完成（done 且 recentCompleted）；
// allTasks 另含一条「更早完成」的 done（默认筛选不纳入，经「全部」可查，seq 131/260）。
export function taskList() {
  const tasks = [
    row({ id: 1, artistId: 101, artistName: '甲画师', roundId: 11, status: 'running', recentCompleted: false, cardCount: 3 }),
    row({ id: 2, artistId: 102, artistName: '乙画师', roundId: 12, status: 'done', recentCompleted: true, cardCount: 5 }),
  ];
  const older = row({ id: 3, artistId: 103, artistName: '丙画师', roundId: 13, status: 'done', recentCompleted: false, cardCount: 1 });
  return { tasks, allTasks: [...tasks, older], now: NOW, windowMs: 24 * HOUR };
}

// 331/332：主/其他判定由服务端 source-order 唯一给出（生产载荷同形带 main 标记）。
const MAIN_SOURCES = ['Y', 'P', 'D'];
const isMain = (key) => MAIN_SOURCES.includes(key);

function source(key, patch) {
  return {
    key,
    main: isMain(key),
    checked: null, retained: null, cursor: null, boundary: null, candidates: null,
    processed: null, done: null, aggregateState: 'unknown', reason: null,
    evidence: null, checkedAt: null, uidStates: [], hasAnomaly: false,
    ...patch,
  };
}

// 失败/恢复事件：形状＝createTaskView 投影输出（id/ts/kind/chainId/source/summary/detail，
// 与 tests/integration/crawl/task-routes.test.js「306 键集断言」对齐）。chainId 相同者由
// orderTimeline 合并为一条恢复条目，内部步骤按 ts 正序、恢复为末位；chainId 由调度层
// 写入 detail（生产路径 scheduler.failRetryable/complete），投影提升到顶层。
// 261-09/10：type＝task-view.js 从 detail.type 投影到顶层的真实失败类型（与 chainId 同法）；
// 三条失败均为「抓取/取数（收录）」阶段，故同为 crawl，时间线标签取 failureLabel('crawl')。
const EVENTS = [
  { id: 2, ts: NOW - 9000, kind: 'failure', chainId: null, type: 'crawl', summary: '限流', detail: { reason: 'rate-limited', type: 'crawl', source: 'P' }, source: 'P' },
  { id: 3, ts: NOW - 7000, kind: 'failure', chainId: 'c1', type: 'crawl', summary: '超时', detail: { reason: 'timeout', type: 'crawl', source: 'Y', chainId: 'c1' }, source: 'Y' },
  { id: 4, ts: NOW - 5000, kind: 'failure', chainId: 'c1', type: 'crawl', summary: '重取', detail: { reason: 'retry', type: 'crawl', source: 'Y', chainId: 'c1' }, source: 'Y' },
  { id: 5, ts: NOW - 3000, kind: 'recovery', chainId: 'c1', summary: '已恢复', detail: { reason: 'recovered', source: 'Y', chainId: 'c1' }, source: 'Y' },
];

// 244/249（D005）：historyRoundCount>0 时按同一轮次形状扩展为 count 条（最新在前，
// roundId/startedAt 均递减），供「45 轮→3 页」分页用例；默认 null＝保持既有两条（9/8）不变。
function manyRounds(count) {
  return Array.from({ length: count }, (_, i) => ({
    roundId: 100 - i,
    batchId: `hist-${i + 1}`,
    kind: 'scheduled', status: 'done',
    startedAt: NOW - (40 + i) * HOUR,
    endedAt: NOW - (39 + i) * HOUR,
    takenAt: NOW - (39 + i) * HOUR,
    snapshot: {
      newPages: 5,
      workCounts: { completeWorks: 2 },
      sources: [
        { key: 'Y', main: true, fields: { checked: 7, newPages: 5 } },
        { key: 'P', main: true, fields: { checked: 3, newPages: 0 } },
      ],
    },
  }));
}

// id=3 追加真实低频来源 K/Q（331/332/338 的 UI 面）；其余任务当前面只有三主来源（334 反例）。
// olderRoundOther：旧第 8 轮追加真实 K。任务 1 与任务 3 共用同一 roundId 8，用于 339 跨画师
// 重新打开同一旧轮次时「其他来源」父组继承的反例（任务 1 当前面仍无低频，334 不受影响）。
function detailFor(id, { emptyHistory = false, withOther = false, olderRoundOther = false, historyRoundCount = null } = {}) {
  const base = row({ id, artistId: 100 + id, artistName: `画师${id}`, roundId: 10 + id, status: 'running', recentCompleted: false, cardCount: 3 });
  return {
    task: base,
    round: { id: 10 + id, batchId: 'cur', kind: 'scheduled', status: 'running', startedAt: NOW - 2 * HOUR, endedAt: null },
    // Y 有可信异常 → 290 首次打开进度组自动展开 Y（Y>P>D）。
    sourceProgress: [
      source('Y', { checked: 10, retained: 4, hasAnomaly: true, uidStates: [{ uid: 7, state: 'active' }] }),
      source('P', { checked: 8, retained: 2 }),
      source('D', {}),
      ...(withOther ? [source('K', { checked: 3, retained: 1 }), source('Q', { checked: 1 })] : []),
    ],
    events: EVENTS.map((e) => ({ ...e })),
    lastRound: {
      // 315：来源卡摘要三项＋通栏完整详情（已重复图片页＋完整/部分作品数、待确认图片页）
      // ——详情不是摘要重复；字段形状与 task-view.js lastRoundSources 投影同形。
      // dupPages＝带跨来源归同证据（page_basis∈{pximg_p_url,md5_equal}）的已重复页；数值为
      // 确定性示意值，e2e 只验结构与终态、不绑真实观测（口径以 settlement/counters 为准）。
      sources: [
        { key: 'Y', main: true, newCount: 4, checked: 10, newPages: 6, dupPages: 2, completeWorks: 3, partialWorks: 1, pendingPages: 1 },
        { key: 'P', main: true, newCount: 2, checked: 8, newPages: 6, dupPages: 1, completeWorks: 1, partialWorks: 2, pendingPages: 3 },
        { key: 'D', main: true, newCount: null, checked: null, newPages: null, dupPages: null, completeWorks: null, partialWorks: null, pendingPages: null },
        ...(withOther ? [
          { key: 'K', main: false, newCount: 1, checked: 3, newPages: 2, dupPages: 0, completeWorks: 1, partialWorks: 0, pendingPages: 0 },
          { key: 'Q', main: false, newCount: 0, checked: 1, newPages: 0, dupPages: 0, completeWorks: 0, partialWorks: 0, pendingPages: 0 },
        ] : []),
      ],
      summary: {
        kpis: [
          { key: 'newPages', value: 12 },
          { key: 'completeWorks', value: null }, // 322：缺可信数保留卡位显示未知/待核实，不填 0
          { key: 'partialWorks', value: 3 },
        ],
        rows: [
          { key: 'checked', value: 18 },
          { key: 'retained', value: 6 },
          { key: 'pending', value: null },
          { key: 'summaryFinal', value: true },
          { key: 'unknown', value: 2 },
        ],
      },
    },
    history: emptyHistory
      ? { confirmedEmpty: true, rounds: [] }
      : {
          confirmedEmpty: false,
          rounds: historyRoundCount == null ? [
            {
              roundId: 9, batchId: 'hist-1', kind: 'scheduled', status: 'done',
              startedAt: NOW - 40 * HOUR, endedAt: NOW - 39 * HOUR, takenAt: NOW - 39 * HOUR,
              snapshot: {
                newPages: 5,
                workCounts: { completeWorks: 2 },
                sources: [
                  { key: 'Y', main: true, fields: { checked: 7, newPages: 5 } },
                  { key: 'P', main: true, fields: { checked: 3, newPages: 0 } },
                  ...(withOther ? [{ key: 'K', main: false, fields: { checked: 2, newPages: 1 } }] : []),
                ],
              },
            },
            {
              roundId: 8, batchId: 'hist-2', kind: 'scheduled', status: 'done',
              startedAt: NOW - 60 * HOUR, endedAt: NOW - 59 * HOUR, takenAt: NOW - 59 * HOUR,
              snapshot: {
                newPages: null,
                sources: [
                  { key: 'Y', main: true, fields: { checked: 4 } },
                  ...(olderRoundOther ? [{ key: 'K', main: false, fields: { checked: 6 } }] : []),
                ],
              },
            },
          ] : manyRounds(historyRoundCount),
        },
  };
}

// id=2 确证空历史（SUP-03）；其余 id=1/3 有真实旧轮次；id>=90 模拟任务不可用（404）。
export function taskDetail(id, options = {}) {
  if (id >= 90) return null;
  return detailFor(id, {
    emptyHistory: id === 2,
    withOther: id === 3,
    olderRoundOther: id === 1 || id === 3,
    ...options,
  });
}

// 装配 S04 三处只读出口的拦截；返回记录器（全部非 GET 请求、已下发详情载荷），供 SUP 断言。
// options.historyRoundCount：给历史分页用例下发指定条数旧轮次（不改载荷形状）。
export async function installTaskRoutes(page, options = {}) {
  const rec = { writes: [], details: [], pref: null };
  // 全局监听：任何浏览动作都不应产生非 GET 请求（SUP-07/12/14/15 的浏览器可观测口径）。
  page.on('request', (req) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method())) {
      rec.writes.push(`${req.method()} ${new URL(req.url()).pathname}`);
    }
  });
  await page.route(
    (url) => url.pathname === '/api/dashboard/tasks'
      || /^\/api\/dashboard\/tasks\/\d+$/.test(url.pathname)
      || /^\/api\/ui-prefs\//.test(url.pathname),
    async (route) => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      const json = (status, value) => route.fulfill({
        status, contentType: 'application/json', body: JSON.stringify(value),
      });
      if (/^\/api\/ui-prefs\//.test(path)) {
        if (req.method() === 'PUT') {
          let value = null;
          try { value = JSON.parse(req.postData() || '{}').value ?? null; } catch { value = null; }
          rec.pref = value;
        }
        return json(200, { key: 'task_split_ratio', value: rec.pref });
      }
      if (path === '/api/dashboard/tasks') return json(200, taskList());
      const id = Number(/^\/api\/dashboard\/tasks\/(\d+)$/.exec(path)[1]);
      const detail = taskDetail(id, { historyRoundCount: options.historyRoundCount ?? null });
      if (detail == null) return json(404, {});
      const body = JSON.stringify(detail);
      rec.details.push({ id, body });
      return route.fulfill({ status: 200, contentType: 'application/json', body });
    },
  );
  return rec;
}
