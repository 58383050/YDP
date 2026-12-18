// 画师身份识别（seq 10 / 方案 §5.1 POST /identify）：单条输入提交时同步做一次检索。
// 输入归一与站点事实解析在 identity/input-resolve.js（seq 835 / R-02 八种等价输入）；
// 本文件解包识别目标与呈现结果，画师建档和绑定由 binding.js 负责。
import { badRequest } from '../errors.js';
import { requireArtist } from './account-guard.js';
import { autoAssociate } from './binding.js';
import { identifyWithFiles } from './split-candidate.js';
import { candidateView } from './candidate-reads.js';
import { resolveIdentifyInput } from './input-resolve.js';

async function identify(repo, input = {}, deps = {}) {
  const resolved = await resolveIdentifyInput(input, deps);
  if (resolved.outcome !== 'ok') return resolved;
  const { artistId, createArtist } = input;
  const { candidates } = resolved;
  if (createArtist === true) {
    if (artistId != null) throw badRequest('conflicting_artist_target');
    const results = await identifyWithFiles({ ...deps, repo, platformClient:deps.clientFor }, candidates);
    return { outcome: 'ok', candidates: candidates.map((candidate, i) => associationView(candidate, results[i])) };
  }
  return resolve(repo, artistId, candidates);
}

// 有目标画师时才落库：弱证据入候选队列（不写账号/绑定表），强证据走 autoAssociate → writeBinding。
// 无目标画师时只返回核对信息，不产生任何写入。
function resolve(repo, artistId, candidates) {
  if (artistId === undefined || artistId === null) {
    return { outcome: 'ok', candidates: candidates.map(candidateView) };
  }
  if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
  requireArtist(repo, artistId);
  return {
    outcome: 'ok',
    candidates: candidates.map((candidate) => associationView(candidate, autoAssociate(repo, { ...candidate, artistId }))),
  };
}

function associationView(candidate, result) {
  const view = candidateView(candidate);
  if (result.queued) {
    return { ...view, queued: true, candidateId: result.candidateId };
  }
  return {
    ...view,
    queued: false,
    skipped: result.skipped === true,
    account: result.skipped ? undefined : result.account,
    conflicts: result.conflicts,
  };
}

// 路由工厂（main.js 只加一行装配）：端点只解包与调用，不写判定（§3.2）。
export function createIdentifyRoutes({ repo, baseUrl = '', clientFor, fetchGet, discoverArtist, db, library, assignOwner }) {
  return [
    {
      method: 'POST',
      path: '/api/identify',
      async handler({ body }) {
        const result = await identify(repo, body ?? {}, { baseUrl, clientFor, fetchGet, db, library, assignOwner });
        for (const bound of result.candidates) {
          if (bound.account && (bound.platform === 'Y' || bound.platform === 'D')) discoverArtist?.(bound.account.artist_id);
        }
        return result;
      },
    },
  ];
}
