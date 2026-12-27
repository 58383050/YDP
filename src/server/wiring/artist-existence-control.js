import { createArtistExistenceProbe } from '../identity/artist-existence.js';
import { observationKey, requireObservationTable } from '../identity/artist-observation.js';

export function createArtistExistenceWiring({
  originOf, httpGet, findControls, acquireExistencePort, auxiliaryEgressOf, runSite, headers, observations,
}) {
  const table = requireObservationTable(observations);
  const probeOptions = headers ? { headers } : {};
  const rawProbe = createArtistExistenceProbe({ originOf, httpGet, ...probeOptions }).probe;
  // F-01：同一 (来源, 查找键, 实际出口) 一轮作业只问一次；对照查询走同一入口，同样去重。
  // 键含实际获授口——别的口上的观测不得顶替本口。
  // 存在性与对照的每一次请求都经端口池取得槽位，用完释放；不接受调用方自造出口。
  // 取槽失败（无可授予口／资格被降级／槽被取消）一律落 uncertain('no_port')：先消费 wait 的
  // rejection 再 cancel，避免 cancelled 逃出 run() 变成 unhandled rejection。
  const probeWithPort = async (artist) => {
    if (artist.platform !== 'P' && runSite) {
      const result = await runSite(artist.platform, route => observe(artist, route), 'catalog', artist.onlyPort);
      return result.outcome === 'no_eligible_port' ? { verdict: 'uncertain', reason: 'no_port' } : result;
    }
    const fixed = auxiliaryEgressOf?.(artist.platform);
    if (fixed) return observe(artist, fixed);
    const handle = typeof acquireExistencePort === 'function' ? acquireExistencePort(artist.onlyPort, artist.platform) : null;
    if (!handle) return { verdict: 'uncertain', reason: 'no_port' };
    handle.wait.catch(() => {});
    if (handle.hasEligible === false) {
      handle.cancel?.();
      return { verdict: 'uncertain', reason: 'no_port' };
    }
    let slot;
    try {
      slot = await handle.wait;
    } catch {
      return { verdict: 'uncertain', reason: 'no_port' };
    }
    try {
      return await observe(artist, { kind: 'port', port: slot.port });
    } finally {
      slot.release();
    }
  };
  async function observe(artist, egress) {
    const key = observationKey(artist.platform, artist, egress.port);
    const cached = table.get(key);
    if (cached) return cached;
    const result = await rawProbe({ ...artist, egress });
    table.set(key, result);
    return result;
  }
  return { probe: probeWithPort, control: probeWithPort, findControls };
}
