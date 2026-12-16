// Pixiv 高清详情专属传输通道（seq 95/96/97/98；G101—G104）。
// 与普通共享图片池分账：不增减 port-pool 的每口 3 图片槽；但 Ajax 元数据仍走同一
// 准入边界（F-04）——先 acquire 该口的 Ajax 槽，再使用该口已验 Cookie；429 只登记
// GM-196 冷却、不换口；401/403/404 等非线路故障不换口。并行上限由
// preview/detail-queue.js 的受控预算承担。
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
      report?.({ phase: 'admission', position: () => handle.position?.() ?? null });
      let grant;
      try {
        grant = await handle.wait;
      } catch {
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
