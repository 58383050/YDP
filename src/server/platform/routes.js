// B02 /api/platform/* 端点装配（方案卷一 §3.1；只有本批已有调用方，不为 B10/B08 预留）：
// - GET  /api/platform/accounts                账号列表：身份恰三字段白名单（1096）＋登录状态（504）
// - POST /api/platform/accounts/:platform/:accountUid/disable
//                                              停用账号（稳定账号标识沿链传递）；缺 confirm:true
//                                              即 400、无凭据删除动作（1097；二审 r4 D3）
// - POST /api/platform/login                   发起 P/D 登录（同平台在途去重）（1098/1099/1044）
// - GET  /api/platform/connection              连接 ping（815/816，M7 接线 connection-state）
// 不新增：「测连通」诊断入口（49）、独立登录浏览器导航/管理入口（1099）、优先级/适配器开关设置端点（B10）。

import { badRequest, conflict, notFound } from '../errors.js';
import { ACCOUNT_PORTS, accountSourceAtPort } from './egress-ports.js';
import { sitePortKey } from '../../shared/site-egress.js';

function portAccountUid(body, platform) {
  if (body?.platform !== platform || typeof body?.accountUid !== 'string' || !body.accountUid) {
    throw badRequest('port_account_platform_mismatch');
  }
  return body.accountUid;
}

export function createPlatformRoutes({ repo, login, accountsReady, connection, galleryAccounts, sitePorts, lapseOf = () => null }) {
  const sourceOf = sitePorts?.accountSource ?? accountSourceAtPort;
  // 504：失效事实带账号时只认该账号；未带账号时仅当该平台只有一个账号才可归属（不跨账号猜测）。
  // 失效优先（与 A02 一致），其次本进程持有该账号会话为有效，否则暂无可信状态。
  function loginStateOf(account, accounts) {
    const lapse = lapseOf(account.platform, account.accountUid);
    const concerned = lapse && (lapse.accountUid
      || accounts.filter((other) => other.platform === account.platform).length === 1);
    if (concerned) return 'lapsed';
    return login.hasVerifiedAccount(account.platform, account.accountUid) ? 'valid' : 'unknown';
  }

  function accountView(port, platform, listAccounts) {
    const account = login.readPortAccount(port);
    if (!account?.bound) return account;
    const savedLoginState = loginStateOf({ platform, accountUid: account.accountUid }, listAccounts());
    return { ...account, savedLoginState };
  }

  const portAccount = '/api/platform/ports/:port/account';
  const logIn = (platform, body, port, proxyPort, flowId) => body?.cookie === undefined
    ? login.startLogin(platform, port, proxyPort)
    : login.importCookie(platform, body.cookie, port, proxyPort, flowId);
  const portRoute = (method, action) => ({
    method,
    path: portAccount,
    handler: ({ params, res, body, query }) => {
      const port = Number(params.port);
      const source = method === 'GET' ? query?.get('platform') : body?.platform;
      res.setHeader('Cache-Control', 'no-store');
      const gallery = sitePorts && Object.hasOwn(galleryAccounts?.formats ?? {}, source);
      if (method === 'PUT' && body?.create === true && sitePorts && (gallery || source === 'P' || source === 'D')) {
        const uid = portAccountUid(body, source);
        sitePorts.add({ source, port }, () => gallery ? sitePorts.link(source, port, uid, true)
          : login.bindPort(port, source, uid, false));
        return { bound: true };
      }
      if (gallery) {
        if (!sitePorts.sources().includes(source) || !sitePorts.list(source).includes(port)) throw notFound('account_port_not_found');
        if (method === 'GET' || method === 'PATCH') return action(port, source, body, galleryAccounts);
        if (method === 'POST') throw badRequest('port_account_platform_mismatch');
        const result = sitePorts.link(source, port, portAccountUid(body, source), method === 'PUT');
        return sitePorts.changed().then(() => result);
      }
      const platform = sourceOf(port);
      if (!platform) throw notFound('account_port_not_found');
      if (source != null && source !== platform) throw badRequest('port_account_platform_mismatch');
      return action(port, platform, body);
    },
  });

  return [
    ...(sitePorts ? [
      { method: 'POST', path: '/api/platform/site-ports', handler: ({ body }) => sitePorts.add(body ?? {}) },
      { method: 'DELETE', path: '/api/platform/site-ports', handler: ({ body }) => sitePorts.remove(body ?? {}) },
    ] : []),
    ...(galleryAccounts ? galleryRoutes(galleryAccounts, sitePorts) : []),
    {
      method: 'GET',
      path: '/api/platform/ports',
      handler: ({ res }) => {
        res.setHeader('Cache-Control', 'no-store');
        if (!sitePorts) return ACCOUNT_PORTS.map(port => ({ port, platform: sourceOf(port), savedAccountUid: login.savedAccountUid(port) }));
        return sitePorts.sources().filter(site => ['P', 'D', 'Y'].includes(site) || Object.hasOwn(galleryAccounts?.formats ?? {}, site))
          .flatMap(platform => sitePorts.list(platform).map(port => ({ port, platform,
            savedAccountUid: sourceOf(port) ? login.savedAccountUid(port) : sitePorts.savedUid(platform, port),
          })));
      },
    },
    {
      method: 'GET',
      path: '/api/platform/port-accounts',
      async handler({ res }) {
        res.setHeader('Cache-Control', 'no-store');
        await accountsReady;
        let accounts;
        const list = () => accounts ??= repo.listAccounts();
        const ports = sitePorts ? ['P', 'D', 'Y'].flatMap(sitePorts.list) : ACCOUNT_PORTS;
        const snapshot = {};
        for (const port of ports) {
          const platform = sourceOf(port);
          snapshot[sitePortKey(platform, port)] = accountView(port, platform, list);
        }
        for (const { source, port, account } of galleryAccounts?.portAccounts() ?? []) {
          snapshot[sitePortKey(source, port)] = account;
        }
        return snapshot;
      },
    },
    portRoute('GET', async (port, platform, body, gallery) => {
      await accountsReady;
      if (gallery) return gallery.portAccounts(platform, port)[0]?.account ?? null;
      return accountView(port, platform, () => repo.listAccounts());
    }),
    portRoute('PATCH', (port, platform, body, gallery) => {
      if (typeof body?.accountUid !== 'string' || typeof body.note !== 'string') {
        throw badRequest('invalid_account_note');
      }
      const saved = gallery ? gallery.savePortNote(platform, port, body.accountUid, body.note)
        : repo.savePortNote(port, body.accountUid, body.note);
      if (!saved) throw conflict('port_account_changed');
      return { note: body.note };
    }),
    portRoute('POST', (port, platform, body) => {
      const state = sitePorts?.status(port);
      if (state && state !== 'ready') throw conflict('port_not_ready');
      return logIn(platform, body, port, port, body?.flowId);
    }),
    portRoute('PUT', (port, platform, body) => login.bindPort(port, platform, portAccountUid(body, platform))),
    portRoute('DELETE', async (port, platform, body) => {
      await login.logoutPort(port, platform, body === null ? undefined : portAccountUid(body, platform));
      return { loggedOut: true };
    }),
    {
      method: 'POST',
      path: '/api/platform/accounts/:platform/:accountUid/verify',
      handler: ({ params }) => {
        const account = repo.findActiveAccount(params.platform, params.accountUid);
        if (!account) throw notFound('not_found');
        return login.verifyStoredAccount(params.platform, account, { preserveActive: true });
      },
    },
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
        const { platform, accountUid } = params;
        const account = repo.findActiveAccount(platform, accountUid);
        if (!account) {
          const err = new Error('not_found');
          err.status = 404;
          throw err;
        }
        login.disableAccount(platform, account);
        return { disabled: true, platform, accountUid };
      },
    },
    {
      method: 'POST',
      path: '/api/platform/login',
      handler: ({ body, res }) => {
        res.setHeader('Cache-Control', 'no-store');
        const { platform, proxyPort, flowId } = body ?? {};
        const validPort = Number.isInteger(proxyPort) && proxyPort >= 1 && proxyPort <= 65535;
        const registeredSource = validPort ? sourceOf(proxyPort) : undefined;
        if (proxyPort !== undefined && (!validPort || (registeredSource && registeredSource !== platform))) {
          throw badRequest('invalid_login_proxy_port');
        }
        return logIn(platform, body, undefined, proxyPort, flowId);
      },
    },
    {
      method: 'POST',
      path: '/api/platform/login/:flowId/reopen',
      handler: ({ params }) => login.reopenFlow(params.flowId),
    },
    {
      method: 'DELETE',
      path: '/api/platform/login/:flowId',
      handler: ({ params }) => login.cancelBrowserLogin(params.flowId),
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

function galleryRoutes(accounts, sitePorts) {
  const base = '/api/platform/gallery-accounts';
  const route = (method, suffix, action) => ({
    method, path: base + suffix,
    handler: async ({ params, body, res }) => {
      res.setHeader('Cache-Control', 'no-store');
      const result = await action(Number(params?.id), body ?? {});
      if (method !== 'GET') await sitePorts?.changed();
      return result;
    },
  });
  return [
    route('GET', '', () => ({ formats: accounts.formats, accounts: accounts.list() })),
    route('POST', '', (_, body) => accounts.save(body)),
    route('PATCH', '/:id', (id, body) => accounts.enable(id, body.enabled)),
    route('DELETE', '/:id', id => accounts.remove(id)),
    route('POST', '/:id/verify', id => accounts.verify(id)),
  ];
}
