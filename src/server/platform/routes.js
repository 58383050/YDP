// B02 /api/platform/* 端点装配（方案卷一 §3.1；只有本批已有调用方，不为 B10/B08 预留）：
// - GET  /api/platform/accounts                账号列表：身份恰三字段白名单（1096）＋登录状态（504）
// - POST /api/platform/accounts/:platform/:accountUid/disable
//                                              停用账号（稳定账号标识沿链传递）；缺 confirm:true
//                                              即 400、无凭据删除动作（1097；二审 r4 D3）
// - POST /api/platform/login                   发起 P/D 登录（同平台在途去重）（1098/1099/1044）
// - GET  /api/platform/login/:flowId           登录流程状态（1098）
// - GET  /api/platform/connection              连接 ping（815/816，M7 接线 connection-state）
// 不新增：「测连通」诊断入口（49）、独立登录浏览器导航/管理入口（1099）、优先级/适配器开关设置端点（B10）。

import { badRequest, conflict, notFound } from '../errors.js';
import { accountSourceAtPort } from './egress-ports.js';

export function createPlatformRoutes({ db, repo, login, accountsReady, connection, lapseOf = () => null }) {
  // 504：失效事实带账号时只认该账号；未带账号时仅当该平台只有一个账号才可归属（不跨账号猜测）。
  // 失效优先（与 A02 一致），其次本进程持有该账号会话为有效，否则暂无可信状态。
  function loginStateOf(account, accounts) {
    const lapse = lapseOf(account.platform, account.accountUid);
    const concerned = lapse && (lapse.accountUid
      || accounts.filter((other) => other.platform === account.platform).length === 1);
    if (concerned) return 'lapsed';
    return login.holdsSession(account.platform, account.accountUid) ? 'valid' : 'unknown';
  }

  const portAccount = '/api/platform/ports/:port/account';
  const logIn = (platform, body, port) => body?.cookie === undefined
    ? login.startLogin(platform, port)
    : login.importCookie(platform, body.cookie, port);
  const portRoute = (method, action) => ({
    method,
    path: portAccount,
    handler: ({ params, res, body }) => {
      const port = Number(params.port);
      const platform = accountSourceAtPort(port);
      if (!platform) throw notFound('account_port_not_found');
      res.setHeader('Cache-Control', 'no-store');
      return action(port, platform, body);
    },
  });

  return [
    portRoute('GET', (port) => login.readPortAccount(port)),
    portRoute('PATCH', (port, _platform, body) => {
      if (typeof body?.accountUid !== 'string' || typeof body.note !== 'string') {
        throw badRequest('invalid_account_note');
      }
      if (!repo.savePortNote(port, body.accountUid, body.note)) throw conflict('port_account_changed');
      return { note: body.note };
    }),
    portRoute('POST', (port, platform, body) => logIn(platform, body, port)),
    portRoute('DELETE', async (port) => {
      await login.logoutPort(port);
      return { loggedOut: true };
    }),
    {
      method: 'GET',
      path: '/api/platform/accounts',
      handler: async () => {
        await accountsReady;
        const accounts = repo.listAccounts(); // SELECT 列面即身份三字段白名单（1096 (2)）
        return accounts.map((account) => ({ ...account, loginState: loginStateOf(account, accounts) }));
      },
    },
    {
      method: 'POST',
      path: '/api/platform/accounts/:platform/:accountUid/disable',
      handler: ({ params, body }) => {
        // 1097 (1)：必须先经明确二次确认——缺 confirm:true 即 400，无任何凭据删除动作。
        if (!body || body.confirm !== true) {
          const err = new Error('confirm_required');
          err.status = 400;
          throw err;
        }
        // 稳定账号标识沿链传递（1096 (2)「稳定身份标识」字段；二审 r4 D3）：platform＋accountUid
        // 定位唯一账号行——同平台另一账号不受影响，会话失效/流程取消同账号作用域。
        const account = db
          .prepare(
            `SELECT id, platform, account_uid FROM platform_account
              WHERE platform = ? AND account_uid = ? AND status = 'active'`,
          )
          .get(params.platform, params.accountUid);
        if (!account) {
          const err = new Error('not_found');
          err.status = 404;
          throw err;
        }
        login.cancelFlow(account.platform);
        repo.disableAccount(account.id, { now: Date.now() });
        login.sessionDisabled(account.platform, account.account_uid);
        return { disabled: true, platform: account.platform, accountUid: account.account_uid };
      },
    },
    {
      method: 'POST',
      path: '/api/platform/login',
      handler: ({ body, res }) => {
        // 1044：只有 P/D 有登录入口；Y 及其他平台拒绝（系统边界上的可达校验）。
        res.setHeader('Cache-Control', 'no-store');
        return logIn(body?.platform, body);
      },
    },
    {
      method: 'GET',
      path: '/api/platform/login/:flowId',
      handler: ({ params }) => {
        const flow = login.getFlow(params.flowId);
        if (!flow) {
          const err = new Error('not_found');
          err.status = 404;
          throw err;
        }
        return flow;
      },
    },
    ...(connection
      ? [
          {
            method: 'GET',
            path: '/api/platform/connection',
            handler: () => connection.ping(),
          },
        ]
      : []),
  ];
}
