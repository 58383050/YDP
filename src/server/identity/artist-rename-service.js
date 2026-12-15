// R-08 名字反查的唯一生产编排：作品号 → 三站当前名。
// 标准名由调用方按 YWiki>Y>D>P 统一求解。
// 本文件不直接 import 适配器工厂，全部经 clientFor(source) 注入；不接旧名搜索。
// 本次反查获授的端口只在结果顶层 `port` 表示一次；P 的严格判定在反查内发一次。
import { resolveWorkArtist } from './work-artist.js';
import { requireObservationTable } from './artist-observation.js';

export function createArtistRenameLookup({ clientFor, observations }) {
  const table = requireObservationTable(observations);
  // 同一作业内同一 (P UID, 实际出口) 只做一次严格判定；后续作品与存在性探针复用 observation/name。
  // 键含出口：不同口上的观测互不顶替（F-01）。
  async function resolveNames({ source, workId, egress }) {
    const port = egress?.port ?? null;
    const resolved = await resolveWorkArtist({ source, workId, clientFor, egress, observations: table });
    if (!resolved.ok) return { ok: false, reason: resolved.reason };
    const names = [];
    // P 的名字只存于严格观测（唯一表示）；Y/D 由反查直接给出。
    if (source !== 'P' && resolved.name) names.push({ source, name: resolved.name });
    if (source !== 'P') return { ok: true, names, port, ...(resolved.accountUid && { uid: resolved.accountUid }) };
    const uid = String(resolved.accountUid ?? '');
    return {
      ok: true,
      names,
      uid,
      port,
      observation: resolved.strictObservation,
    };
  }

  return { resolveNames };
}
