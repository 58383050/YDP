// 添加画师的输入归一（seq 835 / R-02）：八种等价输入 → 画师候选，本文件不写库。
// ① 主页 URL：取一次页面并按 profile.js 反解稳定标识（seq 10/158/R-10 的既有判定，不重写）；
// ② 作品链接、③ 图片 PID、④ 作者 UID、⑤ yid、⑥ Y 作者标签、⑦ D 作者标签、⑧ did：
// 经注入的 clientFor(source) 适配器公开面取站点事实（适配器内部走 platform/http-get.js 唯一出网通道）。
// 唯一画师＝明确证据（binding.js 已登记的 cross_link：作品/画师记录 → 画师的站点正向链接）；
// 多个画师＝全部弱证据候选（进人工确认，不自动绑定）；无结果/非 2xx/挑战/网络失败＝不产候选。
// 本文件不 import platform/adapters/*：来源实现只经 clientFor 注入，依赖方向仍是身份域 → 平台公开面。
import { galleryBooruOrigin, galleryBooruUrl } from '../../shared/gallery-booru.js';
import { badRequest } from '../errors.js';
import { httpGet } from '../platform/http-get.js';
import { homepageUrl, parseHomepageUrl } from '../platform/profile.js';
import { firstPartyOrigin } from '../platform/firstparty.js';
import { catalogLead, artistTagLinkOf, confirmedPixivWork, isPixivHost, pixivShortLinkOf, workLinkOf } from '../platform/source-url.js';
import { artistNamesFromTagMap, danbooruCredits } from './work-artist.js';
import { presentCredits } from './link-credits.js';
import { IDENTIFY_ID_TYPES, parseIdentifyId } from '../../shared/identify-id.js';

const TRANSPORT_OUTCOMES = new Set(['timeout', 'connection', 'read_failed', 'wrong_endpoint']);
const UNCERTAIN = Object.freeze({ outcome: 'uncertain', candidates: [] });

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

// 传输层失败如实报「不可达」；其余（非 2xx/挑战/登录受限/读体失败后的业务态）一律「不确定」。
function failureOutcome(outcome) {
  return TRANSPORT_OUTCOMES.has(outcome) ? 'unreachable' : 'uncertain';
}

function candidate({ platform, accountUid, displayName = '', homepageUrl = null, evidence = [], catalogTag }) {
  // A verified catalog tag identifies the platform account, independently of its association to a local artist.
  return {
    platform,
    accountUid,
    homepageUrl,
    displayName,
    strength: evidence.length > 0 ? 'strong' : 'weak',
    evidence: catalogTag ? [{ kind: 'catalog_tag', tag: catalogTag }, ...evidence] : evidence,
  };
}

function crossLink(url) {
  return [{ kind: 'cross_link', url }];
}

function clientOf(source, clientFor) {
  return typeof clientFor === 'function' ? clientFor(source) : null;
}

// 作品与标签链接共用平台和显式 accountUid 约束（F-08）。
async function resolveReference({ source, workId, name, md5, artistId }, clientFor, input, verification, repo) {
  if (input.platform !== undefined && source !== input.platform) return UNCERTAIN;
  if (name === null) return UNCERTAIN;
  const client = clientOf(source, clientFor);
  let result;
  if (artistId || md5) {
    if (!client) return UNCERTAIN;
    const lookup = md5 ? await client.fetchPostByMd5(md5) : await client.fetchArtistById(artistId);
    if (!lookup.ok) return { outcome: failureOutcome(lookup.outcome), candidates: [] };
    if (md5) result = await resolveNamedWork(source, lookup.id, client, verification, repo, lookup);
    else {
      result = await resolveNamedArtist(source, lookup.name, client);
      if (result.outcome === 'ok' && result.candidates[0].accountUid !== artistId) return UNCERTAIN;
    }
  } else if (firstPartyOrigin(source)) result = await resolveGalleryArtist(source, `id:${workId}`, client);
  else if (name !== undefined) result = await resolveNamedArtist(source, name, client);
  else if (source === 'P') result = await resolvePixivWork(workId, client, verification);
  else result = await resolveNamedWork(source, workId, client, verification, repo);
  if (input.accountUid === undefined || result.outcome !== 'ok') return result;
  const matched = result.candidates.filter(
    (candidate) => candidate.accountUid === String(input.accountUid),
  );
  return matched.length > 0 ? { outcome: 'ok', candidates: matched } : UNCERTAIN;
}

async function resolveGalleryArtist(platform, tags, client) {
  if (!client) return UNCERTAIN;
  const result = await client.fetchPosts({ tags });
  if (!result.ok) return { outcome: failureOutcome(result.outcome), candidates: [] };
  const work = result.works[0];
  if (!work || result.works.some(item => item.accountUid !== work.accountUid)) return UNCERTAIN;
  const home = homepageUrl(platform, work.accountUid, client.origin);
  return { outcome: 'ok', candidates: [candidate({ platform, accountUid: work.accountUid,
    displayName: work.artistName, homepageUrl: home,
    evidence: crossLink(tags.startsWith('id:') ? work.originUrl : home) })] };
}

// 主页输入：一次提交一次取页（C12）；失败如实返回 unreachable，不重试。
// ok 只表示读完响应：404/403/challenge 不是可信终点，不得据此取身份（F-01）。
async function resolveHomepage(input, { baseUrl, url, submitted, clientFor, fetchGet }) {
  if (submitted && firstPartyOrigin(submitted.platform)) {
    if (input.platform !== undefined && input.platform !== submitted.platform) return UNCERTAIN;
    if (input.accountUid !== undefined && String(input.accountUid) !== submitted.stableUid) return UNCERTAIN;
    return resolveGalleryArtist(submitted.platform, submitted.stableUid, clientOf(submitted.platform, clientFor));
  }
  const res = await fetchGet(url.href);
  if (!res.ok) return { outcome: 'unreachable', candidates: [] };
  if (res.status < 200 || res.status >= 300) return UNCERTAIN;
  if (res.headers?.cfMitigated === 'challenge') return UNCERTAIN;
  const lead = submitted === null && pixivShortLinkOf(url.href);
  if (lead) {
    const work = confirmedPixivWork(lead, res.finalUrl);
    return work ? resolveReference(work, clientFor, input) : UNCERTAIN;
  }
  // 没有提交 UID 的画师短链只能由真实 P 主页和画师接口共同确认。
  const artistAlias = submitted === null;
  const parsed = parseHomepageUrl(res.finalUrl, baseUrl || url.origin, { pixivOnly: artistAlias });
  // 主页输入跳到作品页不是短链形态：入口约束（含显式 accountUid）不得被终点覆盖（F-08）。
  if (parsed === null) return UNCERTAIN;
  if (input.platform !== undefined && parsed.platform !== input.platform) return UNCERTAIN;
  if (input.accountUid !== undefined && parsed.stableUid !== String(input.accountUid)) return UNCERTAIN;
  // R-10：入口与终点的 UID 不一致＝不能确认同一主体，保留未知（302 到 /en/users/<uid> 不丢核对义务）。
  if (submitted !== null && submitted.stableUid !== parsed.stableUid) return UNCERTAIN;

  // 终点自报身份与 URL 所指 UID 不一致＝歧义；旧式入口的接口核对也不得绕过本检查（F-03）。
  const declared = res.headers.accountUid;
  if (declared !== '' && declared !== parsed.stableUid) return UNCERTAIN;

  // R-10：旧式 member.php 入口或终点取得 UID 后必须经 P 接口核对；自报头不豁免这条义务。
  if (artistAlias || parsed.legacy || submitted?.legacy === true) {
    return verifyPixivHomepage(input, parsed, res.finalUrl, clientOf('P', clientFor));
  }

  // 主页自报的账号标识＝同一主体的可观测证据。
  if (declared !== '') {
    return homepageCandidate(input, parsed, res.finalUrl, [{ kind: 'homepage_link', url: res.finalUrl }]);
  }
  // 真实 Pixiv 主页（/users、/<lang>/users、/u、member.php）没有测试响应头：
  // 经平台画师查询公开面（与 uid 输入同一条 fetchUser）核对同一 UID，唯一存在＝明确证据（R-02）。
  if (parsed.platform === 'P' && isPixivHost(new URL(res.finalUrl).hostname)) {
    return verifyPixivHomepage(input, parsed, res.finalUrl, clientOf('P', clientFor));
  }
  // 通用 /profile/<平台>/<uid> 测试形态无自报标识：只入候选（弱证据，人工确认）。
  return homepageCandidate(input, parsed, res.finalUrl, []);
}

function homepageCandidate(input, parsed, homepageUrl, evidence) {
  return {
    outcome: 'ok',
    candidates: [
      candidate({
        platform: parsed.platform,
        accountUid: parsed.stableUid,
        displayName: String(input.displayName ?? ''),
        homepageUrl,
        evidence,
      }),
    ],
  };
}

// P 画师查询公开面确认 UID 存在且为同一主体：uid 输入与主页核对共用本判定。
async function confirmPixivUser(uid, client) {
  if (!client) return { outcome: 'uncertain' };
  const res = await client.fetchUser(uid);
  if (!res?.ok) return { outcome: failureOutcome(res?.outcome) };
  if (String(res.user?.uid ?? '') !== String(uid)) return { outcome: 'uncertain' };
  return { outcome: 'ok', name: String(res.user?.name ?? '') };
}

// 主页 URL 已给出唯一 UID；站点画师查询确认该 UID 存在即视为明确证据。
// 查无/挑战/登录受限/身份不符＝不确定；传输失败＝不可达；均不产候选、不写绑定。
async function verifyPixivHomepage(input, parsed, homepageUrl, client) {
  const confirmed = await confirmPixivUser(parsed.stableUid, client);
  if (confirmed.outcome !== 'ok') return { outcome: confirmed.outcome, candidates: [] };
  return {
    outcome: 'ok',
    candidates: [
      candidate({
        platform: 'P',
        accountUid: parsed.stableUid,
        displayName: String(confirmed.name || input.displayName || ''),
        homepageUrl,
        evidence: [{ kind: 'homepage_link', url: homepageUrl }],
      }),
    ],
  };
}

// Pixiv 作品号 → 站点自报的 userId（作品记录 → 画师外键）。
async function resolvePixivWork(pid, client, verification) {
  if (!client) return UNCERTAIN;
  const res = await requestMetadata(verification, (options) => client.fetchIllust(pid, options));
  if (!res?.ok) return { outcome: failureOutcome(res?.outcome), candidates: [] };
  const uid = String(res.illust?.sourceWorkId ?? '');
  if (uid === '' || (verification && !/^[1-9][0-9]*$/.test(uid))) return UNCERTAIN;
  const workUrl = `${client.origin}/artworks/${pid}`;
  return {
    outcome: 'ok',
    ...(verification && { workUrl }),
    candidates: [
      candidate({
        platform: 'P',
        accountUid: uid,
        displayName: String(res.illust?.artistName ?? ''),
        evidence: crossLink(workUrl),
      }),
    ],
  };
}

// Pixiv 作者 UID → 画师记录（R-07 严格存在性，经 confirmPixivUser 唯一判定）。
async function resolvePixivUser(uid, client) {
  const confirmed = await confirmPixivUser(uid, client);
  if (confirmed.outcome !== 'ok') return { outcome: confirmed.outcome, candidates: [] };
  // UID 已由站点画师接口核实为同一主体：该账号主页就是本次核对取得的页面。
  // 与主页 URL 输入共用同一主页构造（P 的 /users/<uid>，非 Pixiv 注入地址走通用测试形态），
  // 以 homepage_link 证据写入，面板只消费这一种已核实主页语义（seq 5/8/461/463/464）。
  const page = homepageUrl('P', String(uid), client.origin);
  return {
    outcome: 'ok',
    candidates: [
      candidate({
        platform: 'P',
        accountUid: String(uid),
        displayName: confirmed.name,
        homepageUrl: page,
        evidence: [{ kind: 'homepage_link', url: page }],
      }),
    ],
  };
}

// 名字 → 站点画师记录：按名字精确匹配（适配器保证），任一名字查不到即整体不确定，
// 不拿已查到的那条冒充「唯一画师」。多个不同画师＝全部弱证据候选（人工确认）。
function requestMetadata(verification, operation, artistName) {
  return verification ? verification(operation, artistName) : operation();
}

async function resolveNames({ platform, names, client, evidenceUrl, verification }) {
  if (names.length === 0) return UNCERTAIN;
  const found = new Map();
  let incomplete = null;
  let onlyEmptyListings = true;
  for (const name of names) {
    const res = await requestMetadata(verification, (options) => client.fetchArtist(name, options), name);
    if (!res?.ok || !res.artist || (galleryBooruOrigin(platform) ? res.artist.id !== name : !/^[1-9][0-9]*$/.test(res.artist.id))) {
      incomplete = failureOutcome(res?.outcome);
      if (!verification) return { outcome: incomplete, candidates: [] };
      onlyEmptyListings &&= res?.emptyListing === true;
      continue;
    }
    // 启动查证保留逐标签对应关系，避免同 UID 的别名覆盖首位署名。
    found.set(verification ? name : String(res.artist.id), { uid: String(res.artist.id), name: String(res.artist.name) });
  }
  const artists = [...found.values()];
  return {
    outcome: incomplete ?? 'ok',
    ...(incomplete && onlyEmptyListings && { missingTagsOnly: true }),
    ...(verification && { workUrl: evidenceUrl }),
    candidates: artists.map((artist) =>
      candidate({
        platform,
        accountUid: artist.uid,
        displayName: artist.name,
        catalogTag: artist.name,
        evidence: artists.length === 1 && (!verification || names.length === 1) ? crossLink(evidenceUrl) : [],
      }),
    ),
  };
}

// Y/D 作品号：Y 取 include_tags 标签类型表里的 artist 条目；D 取 tag_string_artist。
async function resolveNamedWork(platform, workId, client, verification, repo, verifiedPost) {
  if (!client) return UNCERTAIN;
  if (platform !== 'D') {
    const res = verifiedPost ?? await requestMetadata(verification, (options) =>
      client.fetchPostTags({ id: workId, ...options, ...(verification && { verifyId: true }) }));
    if (!res?.ok) return { outcome: failureOutcome(res?.outcome), candidates: [] };
    const credits = { tags: res.orderedTags ?? Object.keys(res.tags ?? {}), types: res.tags };
    const evidenceUrl = galleryBooruOrigin(platform) ? galleryBooruUrl(platform, `id:${workId}`) : `${client.origin}/post/show/${workId}`;
    if (!verification) return presentCredits(repo, platform, credits, evidenceUrl, client, resolveNames);
    const found = await resolveNames({ platform, names: artistNamesFromTagMap(res.tags), client, evidenceUrl, verification });
    return { ...found, work: res.work, credits };
  }
  const res = await requestMetadata(verification, (options) =>
    client.fetchPost(workId, verification ? { ...options, verifyId: true } : options));
  if (!res?.ok) return { outcome: failureOutcome(res?.outcome), candidates: [] };
  const credits = danbooruCredits(res.work);
  if (!verification) return presentCredits(repo, platform, credits, `${client.origin}/posts/${workId}`, client, resolveNames);
  const names = credits.tags.filter(tag => credits.types[tag] === 'artist');
  const found = await resolveNames({
    platform,
    names,
    client,
    evidenceUrl: `${client.origin}/posts/${workId}`,
    verification,
  });
  return { ...found, work: res.work, credits };
}

// Y/D 作者标签：按名字精确匹配画师记录；标签页是该站点的画师归属面。
export async function resolveNamedArtist(platform, name, client) {
  if (!client) return UNCERTAIN;
  const evidenceUrl = galleryBooruOrigin(platform) ? galleryBooruUrl(platform, name) : platform !== 'D'
    ? `${client.origin}/post?tags=${encodeURIComponent(name)}`
    : `${client.origin}/posts?tags=${encodeURIComponent(name)}`;
  return resolveNames({ platform, names: [name], client, evidenceUrl });
}

export function resolveDiscoveryWork(source, workId, clientFor, verifyWork) {
  return resolveReference({ source, workId }, clientFor, {}, verifyWork);
}

export async function resolveIdentifyInput(input = {}, { baseUrl = '', clientFor, fetchGet = httpGet, verifyWork, repo } = {}) {
  if (input.url !== undefined) {
    const url = asCandidateUrl(input.url);
    const submitted = parseHomepageUrl(url.href, baseUrl || url.origin);
    if (submitted === null) {
      const instance = clientFor?.moeSourceOf?.(url.origin);
      const reference = catalogLead(url, instance) ?? artistTagLinkOf(url, instance) ?? workLinkOf(url.href, instance);
      if (reference !== null) return resolveReference(reference, clientFor, input, undefined, repo);
      const artistAlias = url.hostname === 'pixiv.me' && !url.port && !url.username && !url.password &&
        /^\/[A-Za-z0-9_-]+\/?$/.test(url.pathname);
      if (!artistAlias && !pixivShortLinkOf(url.href)) return UNCERTAIN;
    }
    return resolveHomepage(input, { baseUrl, url, submitted, clientFor, fetchGet });
  }
  if (input.text !== undefined) {
    const id = parseIdentifyId(singleString(input.text, 'identify_input_required'));
    if (id === null) return UNCERTAIN;
    input = { ...input, [id.key]: id.id };
  }
  for (const [key, { source, kind }] of Object.entries(IDENTIFY_ID_TYPES)) {
    if (input[key] === undefined) continue;
    const id = singleString(input[key], `${key}_required`);
    if (kind === 'account') return resolvePixivUser(id, clientOf(source, clientFor));
    return resolveReference({ source, workId: id }, clientFor, input, verifyWork, repo);
  }
  if (input.yTag !== undefined) return resolveNamedArtist('Y', singleString(input.yTag, 'y_tag_required'), clientOf('Y', clientFor));
  if (input.dTag !== undefined) return resolveNamedArtist('D', singleString(input.dTag, 'd_tag_required'), clientOf('D', clientFor));
  if (input.platform !== undefined || input.accountUid !== undefined) {
    // 只有平台+UID 时没有可核实的站点记录：弱证据候选待人工，不发请求、不写绑定。
    return {
      outcome: 'ok',
      candidates: [
        candidate({
          platform: singleString(input.platform, 'platform_required'),
          accountUid: singleString(input.accountUid, 'account_uid_required'),
          displayName: String(input.displayName ?? ''),
        }),
      ],
    };
  }
  throw badRequest('identify_input_required');
}
