// 画师身份识别（seq 10 / 方案 §5.1 POST /identify）：单条输入提交时同步做一次检索。
// 输入归一与站点事实解析在 identity/input-resolve.js（seq 835 / R-02 八种等价输入）；
// 本文件解包识别目标与呈现结果，画师建档和绑定由 binding.js 负责。
import { badRequest } from '../errors.js';
import { requireArtist } from './account-guard.js';
import { autoAssociate, createArtistFromIdentification } from './binding.js';
import { importSelected, isCircleCredit } from './link-import.js';
import { resolveIdentifyInput } from './input-resolve.js';
import { enrichCandidateAccounts, resolveCandidateDisplayName } from './profile-preview.js';

async function identify(repo, input = {}, deps = {}) {
  const resolved = await resolveIdentifyInput(input, { ...deps, repo });
  if (resolved.outcome !== 'ok') return resolved;
  const { artistId, createArtist } = input;
  const { candidates } = resolved;
  if (artistId != null) {
    if (createArtist === true) throw badRequest('conflicting_artist_target');
    if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
    requireArtist(repo, artistId);
  }
  const selection = input.selection;
  const selected = !selection ? candidates[0] : candidates.find(c => c.platform === selection.platform
    && (selection.uid ? c.accountUid === selection.uid : c.displayName === selection.tag));
  if (!selected || (selection && !selected.accountUid)) return { outcome: 'uncertain', candidates: [] };
  const explicit = selection && selected.rank !== undefined;
  if (createArtist === true && isCircleCredit(selected, repo)) {
    const result = await importSelected({ ...deps, repo, platformClient: deps.clientFor }, selected, input);
    return { outcome: 'ok', candidates: [associationView(selected, result)] };
  }
  if (artistId != null) {
    if (!selection && selected.strength === 'weak') {
      return {
        outcome: 'ok',
        candidates: candidates.map(candidate => candidate.accountUid && !isCircleCredit(candidate, repo)
          ? associationView(candidate, autoAssociate(repo, { ...candidate, artistId })) : candidate),
      };
    }
    if (selection) {
      const result = await importSelected({ ...deps, repo, platformClient: deps.clientFor }, selected, input);
      return {
        outcome: 'ok',
        candidates: candidates.map(candidate => candidate === selected
          ? associationView(candidate, result) : candidate),
      };
    }
    const results = [];
    for (const candidate of candidates) {
      if (candidate === selected) {
        results.push(await importSelected({ ...deps, repo, platformClient: deps.clientFor }, candidate, input));
      } else if (candidate.accountUid && !isCircleCredit(candidate, repo)) {
        results.push(autoAssociate(repo, { ...candidate, artistId }));
      } else {
        results.push(null);
      }
    }
    return {
      outcome: 'ok',
      candidates: candidates.map((candidate, index) => results[index]
        ? associationView(candidate, results[index]) : candidate),
    };
  }
  if ((createArtist === true || artistId != null) && (explicit || candidates.length === 1 && selected.strength === 'strong')) {
    const result = await importSelected({ ...deps, repo, platformClient: deps.clientFor }, selected, input);
    return { outcome: 'ok', candidates: [associationView(selected, result)] };
  }
  if (createArtist === true && selected.rank === undefined) {
    const results = createArtistFromIdentification(repo, candidates);
    return { outcome: 'ok', candidates: candidates.map((row, i) => associationView(row, results[i])) };
  }
  if (artistId == null) return { outcome: 'ok', candidates };
  return {
    outcome: 'ok',
    candidates: candidates.map(candidate => candidate.accountUid && !isCircleCredit(candidate)
      ? associationView(candidate, autoAssociate(repo, { ...candidate, artistId })) : candidate),
  };
}

function associationView(candidate, result) {
  if (result.queued) {
    return { ...candidate, queued: true, candidateId: result.candidateId };
  }
  return {
    ...candidate,
    queued: false,
    skipped: result.skipped === true || result.created === false,
    account: result.skipped ? undefined : result.account,
    conflicts: result.conflicts,
  };
}

// 路由工厂（main.js 只加一行装配）：端点只解包与调用，不写判定（§3.2）。
export function createIdentifyRoutes({ repo, baseUrl = '', clientFor, fetchGet, discoverArtist, publish, db, library, assignOwner }) {
  return [
    {
      method: 'POST',
      path: '/api/identify',
      async handler({ body }) {
        const result = await identify(repo, body ?? {}, { baseUrl, clientFor, fetchGet, db, library, assignOwner });
        for (const bound of result.candidates) {
          if (!bound.accounts && bound.accountUid && !bound.account?.societyId) {
            const accounts = enrichCandidateAccounts(repo, bound, clientFor);
            if (accounts?.length) {
              bound.accounts = accounts;
              if (!bound.account) {
                const resolvedName = resolveCandidateDisplayName(repo, bound, accounts);
                if (resolvedName) bound.displayName = resolvedName;
              }
            }
          }
          if (bound.account && !bound.skipped && !bound.account.societyId) {
            discoverArtist?.(bound.account.artist_id);
          }
        }
        if (result.candidates.some(row => row.account && !row.skipped || row.queued)) publish?.({ kind: 'identity' });
        return result;
      },
    },
  ];
}
