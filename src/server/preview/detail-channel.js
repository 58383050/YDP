// Pixiv 高清详情专属传输通道（seq 95/96/97/98；G101—G104）。
import { isLineFault } from '../platform/network-health.js';

export function createDetailChannel({ pool } = {}) {
  async function run(task, fn, report = null) {
    if (pool == null) {
      report?.({ phase: 'fetching' });
      const result = await fn(undefined);
      return { ok: result?.ok === true, outcome: result?.outcome ?? (result?.ok ? 'ok' : 'error'), result };
    }
    const accountUid = task?.accountUid ?? null;
    const tried = [];
    const ajaxTask = {
      kind: 'ajax', category: 'detail', accountUid, batchCount: 0, excludePorts: tried,
      get tier() { return task?.tier ?? 'detail'; },
    };
    let last = null;
    // 一次排队竞争所有匹配账号的端口，线路故障只排除已尝试的端口。
    for (;;) {
      const handle = pool.acquire(ajaxTask);
      if (handle.hasEligible === false) {
        handle.cancel?.();
        Promise.resolve(handle.wait).catch(() => {});
        break;
      }
      // Yield only a queued ticket. A granted request is never interrupted.
      let parked;
      report?.({
        phase: 'admission', position: () => handle.position?.() ?? null,
        park() {
          if (!handle.cancel?.()) return null;
          parked = Promise.withResolvers();
          return parked.resolve;
        },
      });
      let grant;
      try {
        grant = await handle.wait;
      } catch {
        if (parked && await parked.promise) continue;
        break;
      }
      report?.({ phase: 'fetching' });
      tried.push(grant.port);
      let result;
      try {
        result = await fn({ kind: 'port', port: grant.port }, grant.port, grant.cookies);
      } catch (error) {
        result = { ok: false, outcome: 'error', error };
      }
      const verdict = grant.release(result);
      const outcome = verdict?.outcome ?? result?.outcome ?? (result?.ok ? 'ok' : 'error');
      if (outcome === 'http_429') {
        return { ok: false, outcome, result, port: grant.port, tried };
      }
      if (!isLineFault(outcome)) {
        return { ok: outcome === 'ok', outcome, result, port: grant.port, tried };
      }
      last = { outcome, result, port: grant.port };
    }
    if (last === null) {
      return { ok: false, outcome: 'no_eligible_port', result: null, port: null, tried };
    }
    return { ok: false, ...last, tried };
  }

  return { run };
}
