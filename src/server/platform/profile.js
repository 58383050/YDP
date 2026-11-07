// 平台主页 URL 与身份标识解析（方案 §2.5 / seq 158）：仅实现已明确的主页/标识解析。
// 各平台「允许何种具体稳定 ID / 网址 / 无账号页面的判定细则」为原件 PENDING 项，本批不填：
// 本文件不臆造 Pixiv/Yande/Danbooru 的真实 URL 模板，只给出可注入 baseUrl 的通用主页形态。
//
// [选择] 用「通用路径 + 注入 baseUrl」承载「已保存的同一平台同一账号主页」语义。
//   理由：原件把各平台真实主页路径/稳定标识列为 PENDING（seq 158 正文末句），本批不得臆造；
//         baseUrl 由组合根注入（与 libraryRoot/schedule 同款注入风格），测试时指向本地假平台服务，
//         生产时由后续批填入真实平台规则。通用路径只是本批内部契约，不宣称任何平台真实 URL 结构。
//   替代方案：按各平台真实 URL 模板硬编码（越权，且 PENDING 未定，判据相同）。
// 该 [选择] 是落地形态，不作验收条件；身份是否可信仍以 probe-verdict.js 的分类为准。
//
// 组件只做两件事：由 (platform, accountUid, baseUrl) 构造主页 URL；由最终 URL 反解稳定标识。
export function homepageUrl(platform, accountUid, baseUrl) {
  return `${trimSlash(baseUrl)}/profile/${encodeURIComponent(platform)}/${encodeURIComponent(accountUid)}`;
}

// 反解最终 URL：不匹配通用主页形态（登录页/错误页/他人页/跨域页/无账号式页面）返回 null，
// 由调用方据此保持「不确定」（seq 158：不能确认同一主体时不以页面可访问认定成功）。
// finalUrl 是外部输入边界：res.url 的 pathname 可含任意百分号序列，new URL 可解析 ≠ 身份段
// 可解码（decodeURIComponent 对畸形百分号抛 URIError），解析/解码失败统一并入 null 返回
// （r10 恢复 r8 的 try/catch；r9 按「不可达」删除的依据被一审 FR-M3-01 实测推翻）。
export function parseHomepageUrl(finalUrl, baseUrl) {
  try {
    const u = new URL(finalUrl);
    const base = new URL(trimSlash(baseUrl));
    if (u.origin !== base.origin) return null;
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts.length < 3 || parts[0] !== 'profile') return null;
    return { platform: decodeURIComponent(parts[1]), stableUid: decodeURIComponent(parts[2]) };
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

function trimSlash(s) {
  return String(s).replace(/\/+$/, '');
}
