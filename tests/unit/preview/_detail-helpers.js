// 详情通道/队列用例共用夹具：可控制完成时点的取图桩与记录型端口池。
import assert from 'node:assert/strict';

export function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export function controlledFetch() {
  const calls = [];
  const fetchDetail = (args) => {
    const gate = deferred();
    calls.push({ ...args, ...gate });
    return gate.promise;
  };
  return { fetchDetail, calls };
}

// 记录每次实际尝试的端口；normal pool 的 acquire 一被调用即失败，证明详情不走普通 3 槽。
export function detailPool({ ports = [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918], resultOf } = {}) {
  const tries = [];
  const cooled = [];
  const acquired = [];
  const cookieOf = (port, accountUid) =>
    (accountUid == null ? `cookie-${port}` : `cookie-${port}-${accountUid}`);
  return {
    tries,
    cooled,
    acquired,
    detailPorts: ({ accountUid = null } = {}) => (accountUid == null
      ? ports.map((port) => ({ port, cookies: cookieOf(port) }))
      : ports.map((port) => ({ port, cookies: cookieOf(port, accountUid) }))),
    markRateLimited(port, ms) {
      cooled.push({ port, ms });
    },
    acquire(task, { onlyPort = null } = {}) {
      const port = onlyPort ?? ports.find(p => !task.excludePorts?.includes(p));
      acquired.push({ ...task, onlyPort });
      return {
        wait: Promise.resolve({
          port,
          cookies: cookieOf(port, task.accountUid ?? null),
          position: () => 0,
          release(result) {
            if (result?.outcome === 'http_429') {
              const ms = Number(result.retryAfter) * 1000;
              if (Number.isFinite(ms) && ms > 0) cooled.push({ port, ms });
              return { action: 'stop', outcome: 'http_429' };
            }
            if (result?.ok) return { action: 'done', outcome: 'ok' };
            const outcome = result?.outcome ?? 'error';
            return {
              action: ['connection', 'timeout', 'read_failed'].includes(outcome) ? 'switch' : 'stop',
              outcome,
            };
          },
        }),
        hasEligible: port != null,
        cancel() {},
        setTier() {
          return true;
        },
      };
    },
    run() {
      throw new Error('normal_pool_run_must_not_be_used_by_detail');
    },
    switchPort() {
      return { allowed: false, next: null };
    },
    __resultOf: resultOf,
    record(port) {
      tries.push(port);
    },
  };
}

export async function expectPending(promise) {
  let settled = false;
  promise.then(() => {
    settled = true;
  }, () => {
    settled = true;
  });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(settled, false);
}
