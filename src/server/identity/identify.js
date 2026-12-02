// 画师身份识别（seq 10 / 方案 §5.1 POST /identify）：单条输入提交时同步做一次检索。
// 输入归一与站点事实解析在 identity/input-resolve.js（seq 835 / R-02 八种等价输入）；
// 本文件只做端点解包与落库：有目标画师时经 binding.js#autoAssociate 唯一写路径，
// 无目标画师时只返回核对信息、不产生任何写入（C12：无队列、无 worker、失败不自动重试）。
import { badRequest } from '../errors.js';
import { requireArtist } from './account-guard.js';
import { autoAssociate } from './binding.js';
import { candidateView } from './candidate-reads.js';
import { resolveIdentifyInput } from './input-resolve.js';

async function identify(repo, input = {}, deps = {}) {
  const resolved = await resolveIdentifyInput(input, deps);
  if (resolved.outcome !== 'ok') return resolved;
  return resolve(repo, input.artistId, resolved.candidates);
}

// 有目标画师时才落库：弱证据入候选队列（不写账号/绑定表），强证据走 autoAssociate → writeBinding。
// 无目标画师时只返回核对信息，不产生任何写入。
function resolve(repo, artistId, candidates) {
  if (artistId === undefined || artistId === null) {
    return { outcome: 'ok', candidates: candidates.map(candidateView) };
  }
  if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
  requireArtist(repo, artistId);
  return { outcome: 'ok', candidates: candidates.map((candidate) => associate(repo, artistId, candidate)) };
}

function associate(repo, artistId, candidate) {
  const result = autoAssociate(repo, {
    artistId,
    platform: candidate.platform,
    accountUid: candidate.accountUid,
    displayName: candidate.displayName,
    evidence: candidate.evidence,
  });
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
export function createIdentifyRoutes({ repo, baseUrl = '', clientFor, fetchGet }) {
  return [
    {
      method: 'POST',
      path: '/api/identify',
      handler: ({ body }) => identify(repo, body ?? {}, { baseUrl, clientFor, fetchGet }),
    },
  ];
}
