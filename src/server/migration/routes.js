// 迁移域 HTTP 边界（seq 517—520）：预检、用户明确启动、状态读取。续传只由启动链触发，不设端点。
export function createMigrationRoutes({ preflight, job }) {
  return [
    { method: 'POST', path: '/api/migration/check', handler: ({ body }) => preflight.check(body ?? {}) },
    { method: 'POST', path: '/api/migration/start', handler: ({ body }) => job.start(body ?? {}) },
    { method: 'GET', path: '/api/migration/status', handler: () => job.status() },
  ];
}
