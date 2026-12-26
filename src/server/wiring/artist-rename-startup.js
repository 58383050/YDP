// 启动后台自动改名装配：只建作业对象，调度权归组合根。
// 名字反查经端口池现有配额（ajax/catalog/background）执行，不新增限速配置。
import { createArtistRenameLookup } from '../identity/artist-rename-service.js';
import { firstPartyOrigin } from '../platform/firstparty.js';
import { createStartupArtistRename } from './artist-rename.js';
import { confirmArtistAbsence } from '../identity/artist-existence.js';
import { orderExistencePorts } from '../platform/port-existence.js';

export function startArtistRenameAtStartup({
  db,
  identityRepo,
  library,
  clients,
  pool, portsReady, auxiliaryEgressOf,
  publish,
  probe,
  control,
  findControls,
  markUnavailable,
  observations,
  logger = () => {},
}) {
  const lookup = createArtistRenameLookup({ clientFor: clients, observations });
  // 存在性闸只有一条实现：探针 + 对照 + 端口池。没有探针/对照就没有闸（判 no_gate）。
  const existenceCheck = probe && control
    ? async (target) => {
        try {
          const controls = findControls?.(target, target.artistId) ?? [];
          // 候选口＝反查原口 1 个＋备用最多 4 个；排序唯一实现见 port-existence.orderExistencePorts。
          const fixed = target.platform !== 'P' && clients.runSite ? { port: target.port } : auxiliaryEgressOf?.(target.platform);
          const available = fixed ? [fixed.port] : typeof pool.existencePorts === 'function' ? pool.existencePorts() : [];
          const ports = orderExistencePorts(target.port, available);
          return await confirmArtistAbsence({
            probe, control, target, controls,
            ports,
            initial: target.initialObservation ?? null,
            initialPort: target.initialObservation ? target.port ?? null : null,
          });
        } catch {
          return { verdict: 'uncertain', reason: 'network' };
        }
      }
    : null;
  const resolveNamesForJob = async ({ source, workId }) => {
    if (source !== 'P' && clients.runSite) {
      return clients.runSite(source, egress => lookup.resolveNames({ source, workId, egress }));
    }
    const fixed = auxiliaryEgressOf?.(source);
    if (fixed || firstPartyOrigin(source)) return lookup.resolveNames({ source, workId, egress: fixed });
    if (source === 'P') await portsReady;
    const handle = pool.acquire({ kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0 });
    handle.wait.catch(() => {});
    if (handle.hasEligible === false) {
      handle.cancel?.();
      return { ok: false, reason: 'no_port' };
    }
    let slot;
    try {
      slot = await handle.wait;
    } catch {
      return { ok: false, reason: 'no_port' };
    }
    try {
      const egress = { kind: 'port', port: slot.port };
      const resolved = await lookup.resolveNames({ source, workId, egress });
      return resolved;
    } catch {
      return { ok: false, reason: 'temporary' };
    } finally {
      slot.release();
    }
  };
  const job = createStartupArtistRename({
    db,
    identityRepo,
    library,
    resolveNames: resolveNamesForJob,
    exists: existenceCheck,
    markUnavailable,
    publish,
    logger,
  });
  return job;
}
