export function createImportRoutes({ queue, wake }) {
  return [
    {
      method: 'POST',
      path: '/api/import/prepare',
      handler: ({ body }) => queue.prepareImport({ file: body?.file }),
    },
    {
      method: 'POST',
      path: '/api/import/confirm',
      handler: ({ body }) => {
        const result = queue.confirmImport({ requestId: body?.requestId });
        wake();
        return result;
      },
    },
    {
      method: 'POST',
      path: '/api/import/cancel',
      handler: ({ body }) => queue.cancelImport({ requestId: body?.requestId }),
    },
    { method: 'GET', path: '/api/import/status', handler: queue.importStatus },
  ];
}
