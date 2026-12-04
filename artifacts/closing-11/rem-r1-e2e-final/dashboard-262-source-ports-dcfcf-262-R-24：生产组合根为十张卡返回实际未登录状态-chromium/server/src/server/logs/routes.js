// 日志域端点（seq 827/828/1104 服务半区 LR；方案 §5.1/§8.7）。路由只做解包与调用，
// 不写判定（§3.2）；全部 /api 前缀。
// - GET /api/logs?q=&category=：827 可搜索查询（唯一取数＝logs/query.js）。
// - POST /api/logs/ui：1104 前端异常采集批量上报的接收面——只收 ui 类条目，逐条经
//   journal 唯一写者（服务端唯一脱敏器后落 log_entry，与引擎日志同表同保留）。
// - POST /api/logs/export：828 脱敏诊断包导出（导出本体＝logs/diagnostics.js）。
export function createLogRoutes({ journal, query, diagnostics }) {
  return [
    {
      method: 'GET',
      path: '/api/logs',
      handler: ({ query: search }) =>
        query.search({
          q: search.get('q') || undefined,
          category: search.get('category') || undefined,
          limit: 200,
        }),
    },
    {
      method: 'POST',
      path: '/api/logs/ui',
      handler: ({ body }) => {
        const entries = body?.entries;
        if (!Array.isArray(entries)) {
          const err = new Error('invalid_entries');
          err.status = 400;
          throw err;
        }
        let saved = 0;
        for (const entry of entries) {
          if (typeof entry?.message !== 'string' || entry.message === '') {
            const err = new Error('invalid_entry');
            err.status = 400;
            throw err;
          }
          // 1104/E2：发送/接收同一字段契约——发送方（error-report.js）载荷为
          // kind/message/location/at 四字段，接收端按同一组落库：message 直入 message 列，
          // kind/location/at 入 detail_json 可读回。前端异常持久化只入 ui 类（其他类目由
          // 域内经 journal.append 落账）；脱敏在 journal 唯一实现内完成。
          journal.append({
            category: 'ui',
            level: typeof entry.level === 'string' && entry.level !== '' ? entry.level : 'error',
            message: entry.message,
            detail: { kind: entry.kind ?? null, location: entry.location ?? null, at: entry.at ?? null },
          });
          saved += 1;
        }
        return { saved };
      },
    },
    {
      method: 'POST',
      path: '/api/logs/export',
      handler: () => diagnostics.exportPackage(),
    },
  ];
}
