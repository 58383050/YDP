// 已核实来源主页 URL 的唯一读取点（seq 5/8/461/463/464/830）：
// 认绑定证据里经主页解析器核实过的 homepage_link，以及现行 R275 写入端以 cross_link 保存的
// 「UID 核对后取得的主页」——后者须经同一主页核对规则（可信主机 + 平台/UID）确认属于本账号，
// 作品/画师记录回链仍排除。platformBaseUrl 是平台 origin，与最终 URL 反解同源。
// 不按平台模板拼装：Y/D 主页模板仍属 PENDING，不得因为界面需要一个链接就发明地址。
import { isAccountHomepage } from '../platform/profile.js';

export function verifiedHomepageUrl(account = {}, platformBaseUrl = null) {
  const evidence = Array.isArray(account.bindingEvidence) ? account.bindingEvidence : [];
  for (const item of evidence) {
    if (!item) continue;
    const url = typeof item.url === 'string' ? item.url.trim() : '';
    if (!/^https?:\/\//i.test(url)) continue;
    if (item.kind === 'homepage_link') return url;
    if (item.kind === 'cross_link'
      && isAccountHomepage(account.platform, account.accountUid, url, platformBaseUrl)) {
      return url;
    }
  }
  return null;
}
