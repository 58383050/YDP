// 生产消费方接线用例的端口池替身：记录 acquire/run 的任务分类与层级，并按调用返回真实形态。
export function recordingPool({ ports = [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918] } = {}) {
  const tasks = [];
  const runs = [];
  const grant = (port) => ({ port, cookies: 'cookie-u1', release() {} });
  return {
    tasks,
    runs,
    acquire(task, options = {}) {
      tasks.push({ ...task, onlyPort: options.onlyPort ?? null });
      const port = options.onlyPort ?? ports.find(p => !task.excludePorts?.includes(p));
      return {
        wait: Promise.resolve(grant(port)),
        hasEligible: port != null,
        cancel() {},
        setTier(tier) {
          tasks.at(-1).tier = tier;
          return true;
        },
      };
    },
    async run(task, fn) {
      runs.push(task);
      const result = await fn({ kind: 'port', port: ports[0] }, ports[0], 'cookie-u1');
      return {
        ok: result?.ok === true || result?.outcome === 'ok',
        outcome: result?.outcome ?? (result?.ok ? 'ok' : 'error'),
        result,
        port: ports[0],
        tried: [ports[0]],
      };
    },
    detailPorts() {
      return ports.map((port) => ({ port, cookies: 'cookie-u1' }));
    },
    markRateLimited() {},
    switchPort() {
      return { allowed: false, next: null };
    },
  };
}
