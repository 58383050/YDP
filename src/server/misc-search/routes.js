// 杂图搜图 HTTP 面（B09 第二段）：批次发现、创建、推进、回读、缩略图、关闭，只解包与调用域装配；
// 挂在既有 createRoutes 里，不另开监听。判定全在 wiring/misc-search.js，本层不写业务。

export function createMiscSearchRoutes({ miscSearch }) {
  return [
    {
      method: 'GET',
      path: '/api/misc-search/folder',
      handler: () => miscSearch.folderStatus(),
    },
    {
      method: 'PUT',
      path: '/api/misc-search/folder',
      handler: ({ body }) => ({ root: miscSearch.setFolder(body?.root), ...miscSearch.folderStatus() }),
    },
    {
      method: 'DELETE',
      path: '/api/misc-search/folder',
      handler: () => { miscSearch.resetFolder(); return miscSearch.folderStatus(); },
    },
    {
      // 批次发现（跨会话恢复）：只读列表，具体回读仍走 /batches/:id。
      method: 'GET',
      path: '/api/misc-search/batches',
      handler: () => miscSearch.list(),
    },
    {
      method: 'POST',
      path: '/api/misc-search/batches',
      handler: ({ body }) => miscSearch.createBatch({ root: body?.root }),
    },
    {
      method: 'POST',
      path: '/api/misc-search/batches/:id/advance',
      handler: ({ params, body }) => miscSearch.advance({
        batchId: Number(params.id),
        limit: body?.limit,
      }),
    },
    {
      method: 'GET',
      path: '/api/misc-search/batches/:id',
      handler: ({ params, query }) => miscSearch.read({
        batchId: Number(params.id),
        restore: query.get('restore') === '1',
        scope: query.get('scope') === null
          ? null
          : query.get('scope').split(',').map(Number).filter((id) => Number.isInteger(id)),
      }),
    },
    {
      // 逐图缩略图（seq 524）：raw 字节由本处理器自写，不经 sendJson；只按 batch+image 取单文件。
      method: 'GET',
      path: '/api/misc-search/batches/:id/images/:imageId/thumb',
      raw: true,
      handler: ({ params, res }) => {
        const { body, contentType } = miscSearch.thumb({
          batchId: Number(params.id),
          imageId: Number(params.imageId),
        });
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': body.byteLength,
          'Cache-Control': 'no-store',
        });
        res.end(body);
      },
    },
    {
      method: 'POST',
      path: '/api/misc-search/batches/:id/close',
      handler: ({ params }) => miscSearch.close({ batchId: Number(params.id) }),
    },
  ];
}
