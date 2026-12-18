// 探活结果分类唯一实现点（方案 §3.2 纪律 2 / §11）：成功 / 不确定 / 仍未恢复只在此判。
// 纯函数：输入 http-get 的观测 obs 与已保存账号身份 expected，输出分类；不触库、不发请求。
// 身份锚点只有两种可信来源：① 平台可反解的主页形态（P 的 /users/<uid>、注入测试平台的
// /profile/<平台>/<uid>）；② 账号绑定证据里已核实的主页 URL（Y/D 等无平台模板的来源）。
// expected.isHomepage＝本次请求目标就是该账号主页（由调用方给出，不读响应头）。
import { parseHomepageUrl, sameAccount } from '../platform/profile.js';
import { usableSession } from '../platform/sessions.js';
import { confirmHomepageIdentity, isNormalHomepage } from './page-identity.js';
import { hasPageNotice } from './page-notice.js';

const uncertain = (reason) => ({ verdict: 'uncertain', reason });

function trimTrailingSlashes(pathname) {
  return String(pathname).replace(/\/+$/, '');
}

// 最终 URL 是否仍是保存的那个主页（同源＋同路径；尾随斜杠不算改页）。
// 查询串可能承载身份（Pixiv 旧式 member.php?id=<uid>）：可反解时按稳定标识比对；
// 不可反解的平台只接受完全相同的查询串（不能把同路径的其他账号/登录页当作同一主页）。
function sameSavedHomepage(finalUrl, savedUrl, baseUrl) {
  try {
    const final = new URL(finalUrl);
    const saved = new URL(savedUrl);
    if (final.origin !== saved.origin) return false;
    if (trimTrailingSlashes(final.pathname) !== trimTrailingSlashes(saved.pathname)) return false;
    const savedIdentity = parseHomepageUrl(savedUrl, baseUrl);
    if (savedIdentity) {
      const finalIdentity = parseHomepageUrl(finalUrl, baseUrl);
      return finalIdentity !== null
        && finalIdentity.platform === savedIdentity.platform
        && finalIdentity.stableUid === savedIdentity.stableUid;
    }
    return final.search === saved.search;
  } catch {
    return false;
  }
}

// 身份核验的唯一判定点：返回 { parsed }（可由平台形态反解）或 { saved: true }（命中保存主页），
// null＝无法确认同一真实账号。
function identityOf(finalUrl, expected) {
  const parsed = parseHomepageUrl(finalUrl, expected.baseUrl);
  if (sameAccount(parsed, expected)) return { parsed };
  if (expected.homepageUrl && sameSavedHomepage(finalUrl, expected.homepageUrl, expected.baseUrl)) return { saved: true };
  return null;
}

export async function classifyObservation(obs, expected) {
  // 149/156/173：超时、代理/连接失败、403/429、可疑重定向、身份不可确认一律「不确定」；
  // 暂态自动恢复阶段的异常（G181）也落在这里，不判成功、不判仍未恢复，故不进入人工故障处理。
  if (obs.errorKind) return uncertain('transient_or_throttled');
  if (obs.status === 403 || obs.status === 429) return uncertain('throttled');
  // 155 H01=B：跨域名/官方域名迁移未选 H01=C，不自动接受，保持不确定并走安全复检。
  if (obs.redirectedOffDomain) return uncertain('cross_domain_migration');

  // 152/158：404/410 只有「请求目标就是该账号主页（expected.isHomepage）＋可信响应」才判
  // 本轮仍未恢复。挑战页、非主页目标、最终身份不可确认（他人页/无法反解）都留在不确定链，
  // 不据单次 404 推进正式档位或记录可信故障。
  // F-12 r19：可信 404/410 的正文带维护/不可用告示时仍是页面级告示——保持不确定与安全复检，
  // 不推进档位、不记可信故障（用户 2026-12-09 裁决）；无告示的照旧结算。
  if (obs.status === 404 || obs.status === 410) {
    if (expected.isHomepage !== true) return uncertain('not_homepage_404');
    if (obs.headers?.cfMitigated === 'challenge') return uncertain('not_normal_homepage');
    if (identityOf(obs.finalUrl, expected) === null) return uncertain('identity_mismatch');
    if (hasPageNotice(obs, expected.accountUid)) return uncertain('not_normal_homepage');
    return { verdict: 'still_not_recovered', reason: 'trusted_404_410' };
  }
  if (obs.status !== 200) return uncertain('unexpected_status');

  // 148/155/162—165：成功不是单次 HTTP 200。最终响应须来自可信官方平台（与 baseUrl 同源）、
  // 最终网址反解出的账号标识与已保存值一致、页面为正常账号主页结构。
  // 主页自身响应门槛先于任何身份核验：挑战、错误/登录页标记、非 HTML 一律就地不确定，
  // 不发起 /ajax/user 二次核验（F-02 熔断重设计）。
  if (obs.headers?.cfMitigated === 'challenge') return uncertain('not_normal_homepage');
  const contentType = String(obs.headers?.contentType ?? '').toLowerCase();
  if (contentType !== '' && !contentType.startsWith('text/html')) return uncertain('not_normal_homepage');

  const identity = identityOf(obs.finalUrl, expected);
  if (identity === null) return uncertain('identity_mismatch'); // 登录/错误/误重定向/他人页
  // 夹具 /profile 形态必须同时具备 pageKind=profile 与匹配账号头；空/非 profile 一律不放行。
  const pageKind = obs.headers?.pageKind ?? '';
  const accountUid = obs.headers?.accountUid ?? '';
  const hasFixtureHeaders = pageKind !== '' || accountUid !== '';
  if (hasFixtureHeaders) {
    if (pageKind !== 'profile') return uncertain('not_profile_page');
    if (accountUid !== expected.accountUid) return uncertain('uid_not_confirmable');
  } else if (identity.parsed) {
    // 真实 Pixiv 主页：先读可见正文的页面级告示，再经同站画师查询 API 确认同一 UID。
    // 平台与 UID 已由上面的 parseHomepageUrl/sameAccount 核实，此处只传已核实的站点契约。
    if (String(identity.parsed.platform).toUpperCase() !== 'P') return uncertain('uid_not_confirmable');
    // F-12 r19：画师接口只读 preload-data 与 JSON，读不到可见正文；维护页同样返回 200 并保留
    // 账号结构，故告示必须先于画师接口判定（与已保存主页分支同一判据，用户 2026-12-09 裁决）。
    if (hasPageNotice(obs, expected.accountUid)) return uncertain('not_normal_homepage');
    const confirmed = await confirmHomepageIdentity(
      obs,
      { origin: new URL(obs.finalUrl).origin, uid: identity.parsed.stableUid },
      expected.fetchGet,
    );
    if (!confirmed?.urlConfirmed) return uncertain(confirmed?.reason ?? 'uid_not_confirmable');
  }
  // identity.saved：最终 URL 仍是被保存的那条已核实主页（来源无平台模板时唯一可信锚点），
  // 不再要求平台专有的画师接口二次核验（原件未给 Y/D 该接口）。
  // G-CAND-155/163：命中保存 URL 只解决「同一地址」；页面仍须是正常主页结构——
  // 登录、错误、维护、拦截页同样返回 200，不得据此判恢复。
  if (identity.saved && !isNormalHomepage(obs, expected.accountUid)) return uncertain('not_normal_homepage');

  // 157 H03=B：需登录时只复用应用已有、明确授权、当前合法的会话；无会话不因 200 恢复，
  // 不新增自动登录、不绕验证码/访问控制、不借用他人凭证。
  if (obs.headers.requiresLogin && usableSession(expected.platform) === null) {
    return uncertain('no_usable_session');
  }
  return { verdict: 'success', reason: 'same_account_homepage' };
}
