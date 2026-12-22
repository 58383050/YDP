// B05 M5 DPY 端点（GM-040/046）：确认门槛、失败集合重试入口（computationId）与逐 target 成败返回。

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export function createDpyRoutes({ computation, publishPanel }) {
  return [
    {
      method: 'POST',
      path: '/api/waterfall/dpy/mark',
      handler: ({ body }) => {
        if (body?.confirmed !== true) fail(400, 'confirmation_required');
        const retryOf = body?.retryOf;
        if (retryOf != null && !Number.isInteger(retryOf)) fail(400, 'invalid_retry');
        const result = computation.mark({ anchorWorkId: body?.anchorWorkId, retryOf });
        if (result?.results?.some((row) => row.status === 'completed')) {
          publishPanel?.({ kind: 'dpy-marked' });
        }
        return result;
      },
    },
  ];
}
