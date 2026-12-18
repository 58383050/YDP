// B05 M4 预览端点（方案 §5.1；seq 691/693/694/695/703/704/705/706 的 HTTP 边界）：
//   GET  /api/preview/hd/:workId?pageKey=  raw 原始字节（200；Content-Type 实际类型、
//        Content-Length、Cache-Control: no-store——缓存唯一权威＝PV/CACHE，浏览器不得再存一份）
//        404 preview_unavailable（reason=not_found|no_source）／415 animatable_excluded／
//        502 preview_fetch_failed（outcome）／400 invalid_work
//   POST /api/preview/prefetch {workId,pageKey?} → {ok:true}：只登记内存预取，不等结果
// 无「清理缓存」端点（703）。本文件只做参数校验与响应写，取图/缓存语义全在 cache→hd。

function fail(status, payload) {
  throw Object.assign(new Error(payload.error), { status, payload });
}

function pageKeyOf(query) {
  const raw = query.get('pageKey');
  // 空串与缺省同指单页卡（不把空串当成另一页，方案观察 O-15）。
  return raw == null || raw === '' ? null : String(raw);
}

function workIdOf(value) {
  const workId = Number(value);
  if (!Number.isInteger(workId) || workId <= 0) fail(400, { error: 'invalid_work' });
  return workId;
}

export function createPreviewRoutes({
  cache, detail = null, scopeOf = () => null, versionOf = null, fetchPreview,
}) {
  function argsOf({ workId, pageKey }) {
    const base = { workId, pageKey, scope: scopeOf(workId) };
    return versionOf ? { ...base, version: versionOf(base) } : base;
  }

  return [
    {
      method: 'GET',
      path: '/api/preview/hd/:workId',
      raw: true, // 二进制正文由本处理器自写，不经 sendJson
      handler: async ({ params, query, res }) => {
        const workId = workIdOf(params.workId);
        const page = { workId, pageKey: pageKeyOf(query) };
        // seq 95/96：当前打开的详情走独立直通调度（最高优先、不排普通业务队列）。
        const result = query.get('local') === '1'
          ? await fetchPreview({ ...page, localOnly: true })
          : detail ? await detail.open(argsOf(page)) : await cache.get(argsOf(page));
        if (!result.ok) {
          if (result.reason === 'animatable_excluded') fail(415, { error: 'animatable_excluded' });
          if (result.reason === 'fetch_failed') {
            fail(502, { error: 'preview_fetch_failed', outcome: result.outcome });
          }
          // not_found（作品/页未发布）与 no_source（无本地也无可用来源）：同一对外原因码。
          fail(404, { error: 'preview_unavailable', reason: result.reason });
        }
        res.writeHead(200, {
          'Content-Type': result.contentType,
          'Content-Length': result.body.byteLength,
          'Cache-Control': 'no-store',
        });
        res.end(Buffer.from(result.body));
      },
    },
    {
      method: 'POST',
      path: '/api/preview/prefetch',
      handler: ({ body }) => {
        const workId = workIdOf(body?.workId);
        cache.prefetch(argsOf({
          workId,
          pageKey: body?.pageKey == null || body.pageKey === '' ? null : String(body.pageKey),
        }));
        return { ok: true };
      },
    },
    {
      // seq 94/G100：等待中的当前高清详情可观测状态与位置（生产读面）。
      method: 'GET',
      path: '/api/preview/detail/status',
      handler: ({ query }) => {
        const workId = workIdOf(query.get('workId'));
        return detail?.status
          ? detail.status(argsOf({ workId, pageKey: pageKeyOf(query) }))
          : { state: 'idle', position: null, running: 0 };
      },
    },
    {
      // seq 95/98：用户关闭详情或切到其它作品时，尚未完成的旧详情转入离开队列（LIFO）。
      method: 'POST',
      path: '/api/preview/detail/leave',
      handler: ({ body }) => {
        const workId = workIdOf(body?.workId);
        detail?.leave(argsOf({
          workId,
          pageKey: body?.pageKey == null || body.pageKey === '' ? null : String(body.pageKey),
        }));
        return { ok: true };
      },
    },
  ];
}
