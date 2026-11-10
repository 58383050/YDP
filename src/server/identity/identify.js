// 画师身份识别（seq 10 / 方案 §5.1 POST /identify）：单条 URL/编号提交时同步做一次检索。
// C12：一次提交只发一次出网请求；无队列、无 worker、无请求表、失败不自动重试。
// 出网唯一经 platform/http-get.js（§5.3 白名单登记）；URL 结构解析复用 platform/profile.js：
// 平台专有 URL 结构未证实处不猜测——不能确认同一主体时返回「不确定/候选待人工」，不写绑定。
// 强证据自动关联调用 identity/binding.js#autoAssociate，后者对强证据只经 writeBinding 同一写路径
// （§5.5：不是第三条人工绑定入口，也不新增第二个写入口）。
import { badRequest } from '../errors.js';
import { httpGet } from '../platform/http-get.js';
import { parseHomepageUrl } from '../platform/profile.js';
import { requireArtist } from './account-guard.js';
import { autoAssociate } from './binding.js';

// 强证据种类与 binding.js 的 STRONG_EVIDENCE_KINDS 同一口径（homepage_link/cross_link）；
// 本文件只产生 homepage_link：平台主页自报的账号标识与最终 URL 反解出的稳定标识一致时成立。
const HOMEPAGE_LINK = 'homepage_link';

function singleString(value, error) {
  if (typeof value !== 'string' || value.trim() === '') throw badRequest(error);
  return value.trim();
}

function asCandidateUrl(value) {
  if (Array.isArray(value) || typeof value !== 'string') throw badRequest('single_input_only');
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw badRequest('invalid_url');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw badRequest('invalid_url');
  return url;
}

function candidateResult(parsed, { homepageUrl, evidence, displayName = '' }) {
  return {
    platform: parsed.platform,
    accountUid: parsed.stableUid,
    homepageUrl,
    displayName,
    strength: evidence.length > 0 ? 'strong' : 'weak',
    evidence,
  };
}

// 一次提交一个目标：有 url 走「取一次页面 + 反解稳定标识」，只有平台+UID 时没有可核实的
// URL 结构（profile.js 不臆造平台模板），返回候选待人工，不发请求、不写绑定。
export async function identify(repo, input = {}) {
  if (input.url !== undefined) {
    const url = asCandidateUrl(input.url);
    // 一次提交一次出网（C12）；失败如实返回 unreachable，不重试。
    const res = await httpGet(url.href);
    if (!res.ok) return { outcome: 'unreachable', candidates: [] };
    const parsed = parseHomepageUrl(res.finalUrl, url.origin);
    if (parsed === null) return { outcome: 'uncertain', candidates: [] };
    // 主页自报的账号标识＝同一主体的可观测证据；缺失或不一致时只入候选（弱证据）。
    const declared = res.headers.accountUid;
    const evidence =
      declared !== '' && declared === parsed.stableUid
        ? [{ kind: HOMEPAGE_LINK, url: res.finalUrl }]
        : [];
    return resolve(repo, input.artistId, candidateResult(parsed, { homepageUrl: res.finalUrl, evidence }), input.displayName);
  }

  if (input.platform !== undefined || input.accountUid !== undefined) {
    const platform = singleString(input.platform, 'platform_required');
    const accountUid = singleString(input.accountUid, 'account_uid_required');
    const candidate = {
      platform,
      accountUid,
      homepageUrl: null,
      displayName: input.displayName ?? '',
      strength: 'weak',
      evidence: [],
    };
    return resolve(repo, input.artistId, candidate, input.displayName);
  }

  throw badRequest('identify_input_required');
}

// 有目标画师时才落库：弱证据入候选队列（不写账号/绑定表），强证据走 autoAssociate → writeBinding。
// 无目标画师时只返回核对信息，不产生任何写入。
function resolve(repo, artistId, candidate, displayName = '') {
  if (artistId === undefined || artistId === null) {
    return { outcome: 'ok', candidates: [candidate] };
  }
  if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
  requireArtist(repo, artistId);
  const result = autoAssociate(repo, {
    artistId,
    platform: candidate.platform,
    accountUid: candidate.accountUid,
    displayName: displayName === null || displayName === undefined ? '' : String(displayName),
    evidence: candidate.evidence,
  });
  if (result.queued) {
    return { outcome: 'ok', candidates: [{ ...candidate, queued: true, candidateId: result.candidateId }] };
  }
  return {
    outcome: 'ok',
    candidates: [
      {
        ...candidate,
        queued: false,
        skipped: result.skipped === true,
        account: result.skipped ? undefined : result.account,
        conflicts: result.conflicts,
      },
    ],
  };
}

// 路由工厂（main.js 只加一行装配）：端点只解包与调用，不写判定（§3.2）。
export function createIdentifyRoutes({ repo }) {
  return [
    {
      method: 'POST',
      path: '/api/identify',
      handler: ({ body }) => identify(repo, body ?? {}),
    },
  ];
}
