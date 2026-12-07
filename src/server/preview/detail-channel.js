// Pixiv 高清详情专属传输通道（seq 95/96/97/98；G101—G104）。
// 与普通共享图片池分账：不增减 port-pool 的每口 3 图片槽；但 Ajax 元数据仍走同一
// 准入边界（F-04）——先 acquire 该口的 Ajax 槽，再使用该口已验 Cookie；429 只登记
// GM-196 冷却、不换口；401/403/404 等非线路故障不换口。并行上限由
// preview/detail-queue.js 的受控预算承担。
import { isLineFault } from '../platform/network-health.js';

export function createDetailChannel({ pool, now = () => Date.now() } = {}) {
  async function run(task, fn, report = null) {
    if (pool == null) {
      report?.({ phase: 'fetching' });
      const result = await fn(undefined);
      return { ok: result?.ok === true, outcome: result?.outcome ?? (result?.ok ? 'ok' : 'error'), result };
    }
    const accountUid = task?.accountUid ?? null;
    const ajaxTask = {
      kind: 'ajax', category: 'detail', tier: 'preview', accountUid, batchCount: 0,
    };
    let candidates = pool.detailPorts({ accountUid, at: now() });
    if (candidates.length === 0) {
      // 全部 Ajax 槽满：按当前详情最高优先排队等下一次释放；无任何合格口才失败。
      const qualified = pool.detailPorts({ accountUid, at: now(), capacity: false });
      if (qualified.length === 0) {
        return { ok: false, outcome: 'no_eligible_port', result: null, port: null, tried: [] };
      }
      candidates = [qualified[0]];
    }
    const tried = [];
    let last = null;
    for (const entry of candidates) {
      if (tried.includes(entry.port)) continue;
      const handle = pool.acquire(ajaxTask, { onlyPort: entry.port });
      if (handle.hasEligible === false) {
        handle.cancel?.();
        Promise.resolve(handle.wait).catch(() => {});
        continue;
      }
      report?.({ phase: 'admission', position: () => handle.position?.() ?? null });
      let grant;
      try {
        grant = await handle.wait;
      } catch {
        continue;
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
