// 账号健康域组合装配（从 main.js 按功能边界拆出）：探活目标、账号范围、归档排除与事件出口。
// 组合根只注入既有只读面（身份账号/归档事件/已核实主页），域内不 import 上层（§3.1 单向依赖）。
import { createAccountHealthServices } from '../account-health/routes.js';
import { verifiedHomepageUrl } from '../identity/account-homepage.js';
import { httpGet } from '../platform/http-get.js';

export function createAccountHealthWiring({ db, clock, publish, platformBaseUrl, repo }) {
  return createAccountHealthServices({
    db,
    clock,
    publish,
    // R-07 / DEBT-11 ⑤：生产探活与 /api/identify 同源 baseUrl。
    baseUrl: platformBaseUrl,
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
    listSelection: repo.listSelection,
    archiveConfirmedOf: (id, pass = {}) => {
      // Share only during synchronous enumeration. Completion checks get fresh facts.
      pass.subjects ??= new Set(repo.listEvents('archive_confirmed').map(event => event.subject));
      return pass.subjects.has(`account:${id}`);
    },
    // 146/148/158：探活目标只取绑定证据里已核实的主页；无已核实主页时保持不确定链、不发请求。
    homepageOf: (account) => verifiedHomepageUrl(account, platformBaseUrl),
    fetchGet: (url, options) => httpGet(url, { ...options, egress: { kind: 'direct' } }),
  });
}
