// 图源适配器状态与实例登记端点（seq 60 / 76 / 88）。
// - 关闭/启用只经注册表动作；注册表本身拒绝基础源 P/Y/D 的逐站暂停。
// - 自定义实例必须先过实例验收流水线，通过后才 active 并默认排到三序队尾。
export function createSourceRoutes({ registry }) {
  function stateOf(row) {
    return {
      source: row.source,
      state: row.state,
      targetDomain: row.target_domain ?? null,
    };
  }

  return [
    {
      method: 'GET',
      path: '/api/sources',
      handler: () => ({ sources: registry.listStates().map(stateOf) }),
    },
    {
      method: 'POST',
      path: '/api/sources/:source/disable',
      handler: ({ params }) => {
        registry.disable(params.source);
        return stateOf(registry.getState(params.source));
      },
    },
    {
      method: 'POST',
      path: '/api/sources/:source/enable',
      handler: ({ params }) => {
        registry.enable(params.source);
        return stateOf(registry.getState(params.source));
      },
    },
    {
      method: 'POST',
      path: '/api/sources/instances',
      handler: async ({ body }) => {
        const result = await registry.runVerification(body?.source, body?.origin);
        return {
          ...result,
          adapter: result.passed ? stateOf(registry.getState(body.source)) : null,
        };
      },
    },
  ];
}
