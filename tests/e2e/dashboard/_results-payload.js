// B04 M5 成果页 e2e 确定性载荷（§14.3：e2e 只验结构与终态，数值不绑真实观测）。
// 同源 webServer（node src/server/main.js）不改 DB；只以 page.route 拦截 S04 成果只读出口
// GET /api/dashboard/results，返回与 src/server/crawl/results.js:115 投影同形的固定载荷。
// 非拦截请求（文档/静态/SSE/其余只读面）走真实服务。
// 分页/钳制语义与 results.js:105-111 一致：筛后集合切 20/页、页号超范围钳到有效范围；
// 文本/来源筛选的匹配口径属服务端（integration 已覆盖），此处只按调用方给定的集合切页。
const NOW = 1700000000000;

const PAGE_SIZE = 20;

const SOURCE_OPTIONS = [{ key: 'Y' }, { key: 'P' }, { key: 'D' }, { key: 'K' }];

const OVERVIEW = {
  kpis: [
    { key: 'newPages', value: 12345 },
    { key: 'completeWorks', value: 678 },
    { key: 'partialWorks', value: 90 },
  ],
  verifiedAt: NOW,
  // 243-05/SR-B06：与 results.js overview 同形。scope.batchId 与顶层 batchId 一致（只随载荷携带，
  // UI 不渲染批次标识，守 444/G465）；scope 另带真实轮次/任务边界；sources 为真实两来源；
  // caliber 为代表性统计口径文案。空数据用例用 setOverview 换成不含三项的载荷验未知文案。
  scope: { batchId: 'B-E2E', roundId: 1, taskScopes: 45 },
  caliber: '可信去重新增（不含原图下载量／请求次数／缓存使用数）',
  sources: ['Y', 'P'],
};

// 45 位参与画师：稳定顺序＝id 递增（与画师列表顺序同义）。
// 每 3 位轮换来源组合，保证 Y/P/D 与低频 K 都真实出现在分组内（331/332/335/340）。
export function makeDataset(count = 45) {
  return Array.from({ length: count }, (_, index) => {
    const id = 101 + index;
    const name = `画师${String(index + 1).padStart(3, '0')}`;
    const participated = index % 3 === 0
      ? ['Y', 'P']
      : index % 3 === 1
        ? ['P']
        : ['Y', 'D', 'K'];
    return { artistId: id, name, participated };
  });
}

// 331/332：主/其他判定由服务端 source-order 唯一给出，载荷与生产同形（main 标记）。
const MAIN_SOURCES = ['Y', 'P', 'D'];

function sourceRow(key, seed) {
  return {
    key,
    main: MAIN_SOURCES.includes(key),
    checked: 100 + seed,
    retained: 40 + seed,
    newPages: 20 + seed,
    completeWorks: 3,
    partialWorks: 2,
    pendingPages: 1,
    dupPages: 0,
  };
}

function groupOf(artist, index) {
  return {
    artistId: artist.artistId,
    name: artist.name,
    participated: artist.participated,
    summary: {
      newPages: 20 + index,
      completeWorks: 3,
      partialWorks: index % 2 === 0 ? 2 : null,
    },
    sources: artist.participated.map((key, position) => sourceRow(key, index + position)),
  };
}

function buildPayload({
  page = 1,
  dataset = makeDataset(),
  overview = OVERVIEW,
  sourceOptions = SOURCE_OPTIONS,
} = {}) {
  const total = dataset.length;
  const pageCount = Math.ceil(total / PAGE_SIZE);
  const wanted = Number.isInteger(Number(page)) ? Number(page) : 1;
  const current = Math.min(Math.max(1, wanted), Math.max(1, pageCount));
  return {
    batchId: 'B-E2E',
    page: current,
    pageSize: PAGE_SIZE,
    total,
    pageCount,
    sourceOptions,
    overview,
    groups: dataset.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map(groupOf),
  };
}

// 安装拦截并返回请求日志与集合改写入口。
// requests 记录每次 GET 的 { page, q, sources }——「客户端只发送、不本地切页」的直接证据。
export async function installResultsRoutes(page, options = {}) {
  const state = {
    dataset: options.dataset ?? makeDataset(),
    overview: options.overview ?? OVERVIEW,
    overviewQueue: [],
    sourceOptions: options.sourceOptions ?? SOURCE_OPTIONS,
  };
  const requests = [];
  await page.route(
    (url) => url.pathname === '/api/dashboard/results',
    async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const url = new URL(route.request().url());
      const request = {
        page: Number(url.searchParams.get('page') ?? '1'),
        q: url.searchParams.get('q') ?? '',
        sources: url.searchParams.get('sources') ?? '',
      };
      requests.push(request);
      if (options.delayMs) await new Promise((resolve) => setTimeout(resolve, options.delayMs));
      // 队列元素＝完整 overview 对象（KPI 数组在 overview.kpis 一层）；空队列回落 setOverview 的单值夹具。
      const overview = state.overviewQueue.shift() ?? state.overview;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(buildPayload({
          ...request,
          dataset: state.dataset,
          sourceOptions: state.sourceOptions,
          overview,
        })),
      });
    },
  );
  return {
    requests,
    setDataset(next) {
      state.dataset = next;
    },
    setOverview(next) {
      state.overview = next;
    },
    setOverviewQueue(list) {
      state.overviewQueue.push(...list);
    },
    reset() {
      requests.length = 0;
    },
  };
}
