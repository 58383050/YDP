// 平台主页 URL 与身份标识解析（方案 §2.5 / seq 158；R-10 补充）。
// 组件只做两件事：由 (platform, accountUid, baseUrl) 构造主页 URL；由最终 URL 反解稳定标识。
// Pixiv 主页的本地化、旧式 member.php、短链与画师子页形态统一由 source-url.js 解析，
// 本文件不另写一套路径规则；通用 /profile/<platform>/<uid> 仍是注入 baseUrl 的测试形态。
// 解析只提取身份：成功反解不等于账号健康，身份是否可信仍以 probe-verdict.js 的分类为准。
import { isLanguageSegment, isPixivHost, segmentsOf } from './source-url.js';
import { artistUrl, firstPartyLink, firstPartyOrigin } from './firstparty.js';

// 画师档案页供适配器读取及面板导航。打开档案不构成账号健康探测证据。
export function isYandeArtistWiki(finalUrl, origin, name) {
  const target = new URL(finalUrl);
  return target.origin === new URL(origin).origin && target.pathname === '/wiki/show'
    && target.searchParams.size === 1 && target.searchParams.get('title') === name;
}

export function booruArtistUrl(platform, id, origin) {
  if (platform === 'Y') return `${origin ?? 'https://yande.re'}/artist/show/${encodeURIComponent(id)}`;
  if (platform === 'D') return `${origin ?? 'https://danbooru.donmai.us'}/artists/${encodeURIComponent(id)}`;
  return null;
}

// R-07：P 的真实主页形态是 /users/<uid>；注入的非 Pixiv 地址（测试假平台）仍用通用
// /profile/<平台>/<uid>，该形态只属测试平台自身的路径约定。
// 真实 Pixiv 域下不存在 Y/D 主页模板（seq 158 PENDING）：此时返回 null，调用方不得据此发请求；
// 生产探活只认账号绑定证据里已核实的主页 URL（见 probeTarget）。
export function homepageUrl(platform, accountUid, baseUrl) {
  if (firstPartyOrigin(platform)) return artistUrl(platform, accountUid);
  const root = trimSlash(baseUrl);
  if (isPixivBaseUrl(root)) {
    if (String(platform).toUpperCase() === 'P') {
      return `${root}/users/${encodeURIComponent(accountUid)}`;
    }
    return null;
  }
  return `${root}/profile/${encodeURIComponent(platform)}/${encodeURIComponent(accountUid)}`;
}

// 探活目标：已核实的账号主页（唯一可信目标）优先；无保存证据时只接受可由平台规范形态
// 直接确定的目标（P 的 /users/<uid>，或测试平台的 /profile 形态）。都拿不到＝null，不发请求。
// verifiedHomepageOf 由组合根注入（identity/account-homepage.js#verifiedHomepageUrl），
// 本层不 import identity 域。
export function probeTarget(account, baseUrl, verifiedHomepageOf = () => null) {
  const saved = verifiedHomepageOf(account, baseUrl);
  if (typeof saved === 'string' && saved !== '') return saved;
  return homepageUrl(account?.platform, account?.accountUid, baseUrl);
}

// 缺省/相对 baseUrl（组合根未注入时的空串）没有主机名，按通用形态处理。
function isPixivBaseUrl(baseUrl) {
  try {
    return isPixivHost(new URL(baseUrl).hostname);
  } catch {
    return false;
  }
}

// Pixiv 画师主页 → UID：/<lang>/users/<uid>、/users/<uid>、/users/<uid>/illustrations、
// /u/<uid> 短链、旧式 member.php?id=<uid>。只提取身份，不判账号健康。
// legacy=true 表示旧式 member.php：取得 UID 后须经 P 画师接口核对（R-10）。
function pixivUidOf(u) {
  if (u.pathname.toLowerCase() === '/member.php') {
    const id = u.searchParams.get('id');
    return /^\d+$/.test(id ?? '') ? { uid: id, legacy: true } : null;
  }
  const segments = segmentsOf(u);
  const lower = segments.map((segment) => segment.toLowerCase());
  if (lower.length === 2 && lower[0] === 'u' && /^\d+$/.test(segments[1])) {
    return { uid: segments[1], legacy: false };
  }
  const at = lower.indexOf('users');
  if (at === 0 || (at === 1 && isLanguageSegment(segments[0]))) {
    const uid = segments[at + 1];
    if (!/^\d+$/.test(uid ?? '')) return null;
    if (lower.length === at + 2) return { uid, legacy: false };
    if (lower.length === at + 3 && lower[at + 2] === 'illustrations') return { uid, legacy: false };
  }
  return null;
}

// 反解最终 URL：不匹配主页形态（登录页/错误页/他人页/跨域页/作品页/无账号式页面）返回 null，
// 由调用方据此保持「不确定」（seq 158：不能确认同一主体时不以页面可访问认定成功）。
// finalUrl 是外部输入边界：res.url 的 pathname 可含任意百分号序列，new URL 可解析 ≠ 身份段
// 可解码（decodeURIComponent 对畸形百分号抛 URIError），解析/解码失败统一并入 null 返回
// （r10 恢复 r8 的 try/catch；r9 按「不可达」删除的依据被一审 FR-M3-01 实测推翻）。
export function parseHomepageUrl(finalUrl, baseUrl) {
  try {
    const u = new URL(finalUrl);
    const link = firstPartyLink(u);
    if (link || u.hostname === 'bsky.app') return link?.platform ? link : null;
    const base = new URL(trimSlash(baseUrl));
    const sameOrigin = u.origin === base.origin;
    const parts = u.pathname.split('/').filter(Boolean);
    // 通用测试形态 /profile/<platform>/<uid>；真实 P 主页 /users/<uid>（平台由请求方给定）。
    if (parts.length >= 3 && parts[0] === 'profile') {
      if (!sameOrigin) return null;
      return { platform: decodeURIComponent(parts[1]), stableUid: decodeURIComponent(parts[2]) };
    }
    // 真实 Pixiv 形态只认可信 host（F-01）：同源例外只适用于上面的通用 /profile/<platform>/<uid>，
    // 否则注入 baseUrl 的非 Pixiv 终点也能把 /users/<uid> 变成身份。
    if (!isPixivHost(u.hostname)) return null;
    const found = pixivUidOf(u);
    if (found === null) return null;
    return found.legacy
      ? { platform: 'P', stableUid: found.uid, legacy: true }
      : { platform: 'P', stableUid: found.uid };
  } catch {
    return null;
  }
}

// 同一平台同一账号：以最终 URL 反解出的稳定标识与已保存账号标识比对（seq 156 H02=A）。
export function sameAccount(parsed, expected) {
  return (
    parsed !== null &&
    parsed.platform === expected.platform &&
    parsed.stableUid === expected.accountUid
  );
}

// 已保存的证据 URL 是否就是该账号主页：与最终 URL 反解共用同一主页核对规则
// （可信主机 + 平台/UID 比对），不另写一套路径判定；baseUrl 是该平台的 origin。
// 身份域用它区分现行 R275 写入的 cross_link 主页证据与作品回链（/artworks/<id>）。
export function isAccountHomepage(platform, accountUid, url, baseUrl) {
  if (platform == null || accountUid == null) return false;
  return sameAccount(parseHomepageUrl(url, baseUrl), { platform, accountUid: String(accountUid) });
}

function trimSlash(s) {
  return String(s).replace(/\/+$/, '');
}
