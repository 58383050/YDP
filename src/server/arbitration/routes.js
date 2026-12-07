// 待核队列的 HTTP 读/写面（seq 536 第 5 段）：用户/审核席可列出冲突、登记新冲突、
// 记录一次最终裁决。只转发队列模块，不在路由层复制五字段校验。
const BASE = '/api/arbitration/pending';

export function createArbitrationRoutes({ queue }) {
  return [
    {
      method: 'GET',
      path: BASE,
      handler: ({ query }) => {
        const status = query.get('status');
        return { items: queue.list(status == null || status === '' ? {} : { status }) };
      },
    },
    {
      method: 'POST',
      path: BASE,
      handler: ({ body }) => queue.add(body),
    },
    {
      method: 'POST',
      path: `${BASE}/:id/resolve`,
      handler: ({ params, body }) => queue.resolve(params.id, body?.resolution),
    },
  ];
}
