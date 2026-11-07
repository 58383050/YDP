// 探活结果分类唯一实现点（方案 §3.2 纪律 2 / §11）：成功 / 不确定 / 仍未恢复只在此判。
// 纯函数：输入 http-get 的观测 obs 与已保存账号身份 expected，输出分类；不触库、不发请求。
import { parseHomepageUrl, sameAccount } from '../platform/profile.js';
import { usableSession } from '../platform/sessions.js';

const uncertain = (reason) => ({ verdict: 'uncertain', reason });

export function classifyObservation(obs, expected) {
  // 149/156/173：超时、代理/连接失败、403/429、可疑重定向、身份不可确认一律「不确定」；
  // 暂态自动恢复阶段的异常（G181）也落在这里，不判成功、不判仍未恢复，故不进入人工故障处理。
  if (obs.errorKind) return uncertain('transient_or_throttled');
  if (obs.status === 403 || obs.status === 429) return uncertain('throttled');
  // 155 H01=B：跨域名/官方域名迁移未选 H01=C，不自动接受，保持不确定并走安全复检。
  if (obs.redirectedOffDomain) return uncertain('cross_domain_migration');

  // 152：对保存的原平台原账号主页发出真实请求并得可信 404/410 → 本轮有效「仍未恢复」；
  // 作品 404 / 作者列表接口 404 不冒充主页 404（isHomepage 由请求目标给出）。
  if (obs.status === 404 || obs.status === 410) {
    if (!obs.headers.isHomepage) return uncertain('not_homepage_404');
    return { verdict: 'still_not_recovered', reason: 'trusted_404_410' };
  }
  if (obs.status !== 200) return uncertain('unexpected_status');

  // 148/155/162—165：成功不是单次 HTTP 200。最终响应须来自可信官方平台（与 baseUrl 同源）、
  // 最终网址反解出的账号标识与已保存值一致、页面为正常账号主页结构。
  const parsed = parseHomepageUrl(obs.finalUrl, expected.baseUrl);
  if (!sameAccount(parsed, expected)) return uncertain('identity_mismatch'); // 登录/错误/误重定向/他人页
  if (obs.headers.pageKind !== 'profile') return uncertain('not_profile_page'); // 登录/错误/验证码/拦截页

  // 156 H02=A：最终网址账号稳定标识与保存值一致；158 H04=B：无可靠账号式标识的平台
  // （PENDING 细则，本批不填）headers.accountUid 为空，保持不确定，不以页面可访问/标签页 200 认定成功。
  if (obs.headers.accountUid !== expected.accountUid) return uncertain('uid_not_confirmable');

  // 157 H03=B：需登录时只复用应用已有、明确授权、当前合法的会话；无会话不因 200 恢复，
  // 不新增自动登录、不绕验证码/访问控制、不借用他人凭证。
  if (obs.headers.requiresLogin && usableSession(expected.platform) === null) {
    return uncertain('no_usable_session');
  }
  return { verdict: 'success', reason: 'same_account_homepage' };
}
