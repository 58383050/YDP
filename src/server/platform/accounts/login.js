// Platform account and per-port sign-in share the same external browser and verification flow.
import { randomUUID } from 'node:crypto';
import { withTransaction } from '../../db.js';
import { badRequest, conflict, notFound } from '../../errors.js';
import { galleryGet } from '../http-get.js';
import { activateSession, invalidateSession, sessionAccountUid } from '../sessions.js';
import { decryptCredential, encryptCredential } from './credential-cipher.js';
import { openSystemBrowser } from './system-browser.js';
import { galleryLoginUrl } from './gallery-login.js';
import { createStoredSessionVerifier } from './stored-session.js';
import { verifyDanbooruSession } from './danbooru-session.js';
import { verifyYandereSession } from './yandere-session.js';
import { readCookieHeader } from './cookie-header.js';
import { pixivSessionUid, verifyPixivSession } from './pixiv-session.js';
import { resolveSessionEgress, sessionNetworkDetail } from './session-egress.js';
import { isLineFault, pickHealthyLine } from '../network-health.js';

const ACCOUNT_SESSION_TIMEOUT_MS = 15000;

// 站点登录/验证协议（登录域职责，与适配器取数协议分离；§11 行 1—3）。
const PROTOCOLS = {
  P: {
    loginPath: '/login.php',
    verify: verifyPixivSession,
  },
  D: {
    loginPath: '/login',
    verify: verifyDanbooruSession,
  },
  Y: {
    loginPath: '/user/login',
    verify: verifyYandereSession,
  },
};

export function createAccountLogin({ db, repo, credentialKey, publish, now = Date.now, openBrowser = openSystemBrowser, onBound, onPortChanged, request = galleryGet, lapseOf } = { }) {
  // @state-holder login-flows — 本进程登录流程、同一平台或端口在途去重与退出标志。
  const flows = new Map(); // Active link operations by flow ID.
  const inflightByScope = new Map();
  let exiting = false;

  function baseUrlFor(platform) {
    // target_domain 存完整 origin（含 scheme），直接拼路径。
    const row = db.prepare('SELECT target_domain FROM source_adapter WHERE source = ?').get(platform);
    return row?.target_domain ?? null;
  }

  async function verifyAccountSession(platform, { cookies, uid }, proxyPort, interrupted = () => exiting) {
    const baseUrl = baseUrlFor(platform);
    const route = await resolveSessionEgress(baseUrl, proxyPort);
    if (interrupted()) return { ok: false, reason: 'verification_interrupted' };
    if (route.configurationError) return { ok: false, reason: 'invalid_proxy', detail: route.configurationError };

    const timeoutMs = platform === 'Y' ? undefined : ACCOUNT_SESSION_TIMEOUT_MS;
    // S06-B（seq 49）：应用级代理线路验证与自动切换并入本进程的会话核验流程。
    // 只对「环境/系统代理」这类可替换线路做健康选择；用户显式选择的代理端口属端口池
    // 规则族，不在本处换线。403/429 不是线路故障，pickHealthyLine 会停在当前线路，
    // 不借换线绕过源站授权/限流。
    const proxyLine = route.egress?.kind === 'proxy' ? route : null;
    const lines = proxyLine
      ? [{ ...proxyLine }, { egress: { kind: 'direct' }, label: '直连' }]
      : [{ ...route }];
    // 线路健康选择复用真实会话核验本身（不额外发探测请求）：连接/超时/读失败才换下一条线，
    // 403/429 等源站授权或限流故障停在当前线路，不借换线绕过。
    let first = null;
    const verifyOnLine = async (line) => {
      const verdict = await PROTOCOLS[platform].verify({
        baseUrl, cookies, uid, egress: line.egress, request, timeoutMs,
      });
      const mapped = { ...verdict, outcome: verdict.reason, lineFault: isLineFault(verdict.reason) };
      if (first == null) first = { line, verdict: mapped };
      return mapped;
    };
    const picked = await pickHealthyLine(lines, baseUrl, { verify: verifyOnLine });
    if (interrupted()) return { ok: false, reason: 'verification_interrupted' };
    // 全部线路都是线路故障：保留第一条（用户配置线路）的真实诊断，不用后备直连的结果覆盖。
    const chosen = picked.line != null ? picked : first;
    const verdict = chosen.verdict;
    return timeoutMs && !verdict.ok
      ? { ...verdict, detail: sessionNetworkDetail(verdict, chosen.line.label ?? route.label, timeoutMs) }
      : verdict;
  }

  function loginScope(platform, port) {
    if (port == null) return platform;
    if (savedAccountUid(port) !== null) throw conflict('port_account_occupied');
    return port;
  }

  function startLogin(platform, port, proxyPort = port) {
    if (exiting) throw Object.assign(new Error('app_exiting'), { status: 503 });
    const page = port == null && galleryLoginUrl(platform);
    if (page) {
      const result = { loginUrl: page };
      return openLoginPage(result).then(() => result);
    }
    const protocol = PROTOCOLS[platform];
    if (!Object.hasOwn(PROTOCOLS, platform) || (platform === 'Y' && port == null)) {
      const err = new Error('no_login_for_platform');
      err.status = 400;
      throw err;
    }
    const scope = loginScope(platform, port);
    const existing = inflightByScope.get(scope);
    if (existing) {
      if (!existing.flowId) throw conflict('login_in_progress');
      return existing.opening ? existing.opening.then(() => snapshot(existing)) : snapshot(existing);
    }
    if (!credentialKey) return { platform, status: 'failed', reason: 'credential_key_missing' };
    const flowId = randomUUID();
    const baseUrl = baseUrlFor(platform);
    const loginUrl = `${baseUrl}${protocol.loginPath}`;
    const flow = { flowId, platform, port, proxyPort, loginUrl, status: 'awaiting', reason: null };
    flows.set(flowId, flow);
    inflightByScope.set(scope, flow);
    flow.opening = openLoginPage(flow);
    return flow.opening.then(() => snapshot(flow));
  }

  async function importCookie(platform, value, port, proxyPort = port, flowId) {
    if (!Object.hasOwn(PROTOCOLS, platform) || (platform === 'Y' && port == null)) throw badRequest('cookie_import_not_supported');
    const cookies = readCookieHeader(value);
    const uid = platform === 'P' ? pixivSessionUid(cookies) : null;
    if (platform === 'P' && !uid) throw badRequest('invalid_cookie');
    if (exiting) throw Object.assign(new Error('app_exiting'), { status: 503 });
    const scope = loginScope(platform, port);
    const existing = inflightByScope.get(scope);
    if (flowId !== undefined) {
      if (!existing || existing.flowId !== flowId || existing.status !== 'awaiting') throw conflict('login_finished');
    } else if (existing) throw conflict('login_in_progress');
    if (!credentialKey) return { status: 'failed', reason: 'credential_key_missing' };
    const flow = existing ?? { platform, port, proxyPort, reason: null };
    flow.status = 'verifying';
    flow.disabledUids = new Set();
    flow.detail = undefined;
    inflightByScope.set(scope, flow);
    try {
      const verdict = await verifyAccountSession(platform, { cookies, uid }, flow.proxyPort, () => flow.status === 'failed');
      if (flow.status === 'failed') return snapshot(flow);
      if (!verdict.ok) {
        rejectImport(flow, verdict.reason, verdict.detail);
      } else if (flow.disabledUids.has(verdict.uid)) {
        failFlow(flow, 'account_disabled');
      } else {
        if (platform === 'Y') saveYandereSession(port, cookies, verdict);
        else savePlatformSession(platform, cookies, verdict, port);
        finishLogin(flow);
      }
    } catch {
      if (flow.status !== 'failed') rejectImport(flow, 'verify_failed');
    }
    return flow.status === 'awaiting' ? { ...snapshot(flow), status: 'failed' } : snapshot(flow);
  }

  function rejectImport(flow, reason, detail) {
    if (!flow.flowId) failFlow(flow, reason);
    else {
      flow.status = 'awaiting';
      flow.reason = reason;
    }
    flow.detail = detail;
  }

  function saveYandereSession(port, cookies, { uid, username, email = null }) {
    const previous = loadPortSession(repo.readPortAccount(port));
    const payload = { cookies, email: email ?? (previous?.accountUid === uid ? previous.email : null) };
    const credential = encryptCredential(credentialKey, JSON.stringify(payload));
    repo.saveYandereSession({ port, accountUid: uid, username, ...credential });
    onPortChanged?.(port);
  }

  function savePlatformSession(platform, cookies, { uid, username, email }, port) {
    const timestamp = now();
    const credential = encryptCredential(credentialKey, cookies);
    withTransaction(db, () => {
      const accountId = repo.upsertAccount({
        platform,
        accountUid: uid,
        platformUsername: username,
        now: timestamp,
      });
      repo.saveCredential(accountId, { ...credential, now: timestamp });
      if (port != null) {
        const protectedEmail = email ? JSON.stringify(encryptCredential(credentialKey, email)) : null;
        if (!repo.bindPortAccount(port, { id: accountId }, protectedEmail)) throw conflict('port_account_occupied');
      }
    });
    storedSessions.recordVerified(platform, uid, credential.iv);
    const outcome = activateSession({
      platform,
      accountUid: uid,
      username,
      cookies,
      activatedAt: now(),
    });
    if (outcome === 'recovered') {
      // 812/§1.3：恢复事实经 publish 发布（展示面 B08）；任务恢复触发位在 sessions.js（813）。
      publish({ type: 'login_restored', platform });
    }
    // 594 绑定完成回调（组合根注入）：触发历史补捞；错误由注入方自理，不回写流程状态
    //（登录已成功，补捞失败交既有退避/重试，不虚报也不阻断登录结果）。
    // 排在关窗之前：登录成功事实须先于任何读到 success 的请求落盘（504 账号状态）。
    if (onBound) {
      void Promise.resolve()
        .then(() => onBound({ platform, accountUid: uid, username, port }))
        .catch(() => {});
    }
  }

  function finishLogin(flow) {
    flow.status = 'success';
    flow.reason = null;
    inflightByScope.delete(flow.port ?? flow.platform);
    flows.delete(flow.flowId);
  }

  function failFlow(flow, reason) {
    flow.status = 'failed';
    flow.reason = reason;
    flow.detail = undefined;
    const scope = flow.port ?? flow.platform;
    if (inflightByScope.get(scope) === flow) inflightByScope.delete(scope);
    flows.delete(flow.flowId);
  }

  function activeBrowserLogin(flowId) {
    const flow = flows.get(flowId);
    if (!flow) throw conflict('login_finished');
    return flow;
  }

  async function openLoginPage(flow) {
    try {
      await openBrowser(flow.loginUrl);
      flow.openError = undefined;
    } catch {
      flow.openError = 'browser_launch_failed';
    }
  }

  async function reopenFlow(flowId) {
    const flow = activeBrowserLogin(flowId);
    await openLoginPage(flow);
    return snapshot(flow);
  }

  function cancelBrowserLogin(flowId) {
    const flow = activeBrowserLogin(flowId);
    failFlow(flow, 'cancelled');
    return snapshot(flow);
  }

  function snapshot(flow) {
    const { flowId, platform, status, reason, loginUrl, openError } = flow;
    return { flowId, platform, status, reason, loginUrl, openError,
      ...(flow.detail ? { detail: flow.detail } : {}),
      ...(flow.port == null && flow.loginUrl ? { proxyPort: flow.proxyPort } : {}),
    };
  }

  function loadPortSession(stored) {
    if (!stored) return null;
    const { cipher, iv, email, ...identity } = stored;
    if (identity.savedAccountId != null) {
      return {
        ...identity, cookies: decryptStoredCredential({ cipher, iv }),
        email: email ? decryptStoredCredential(JSON.parse(email)) : null,
      };
    }
    const plaintext = decryptStoredCredential({ cipher, iv });
    // Existing records contain a Cookie header in the ciphertext and may have a separate email column.
    const session = plaintext?.startsWith('{') ? JSON.parse(plaintext) : { cookies: plaintext, email };
    return { ...identity, cookies: session.cookies, email: session.email };
  }

  function readPortAccount(port) {
    const stored = loadPortSession(repo.readPortAccount(port));
    if (!stored || (stored.savedAccountId == null && !stored.cookies)) return null;
    const { accountUid, name, email, note } = stored;
    return {
      accountUid, name, email,
      ...(note === null ? {} : { note }),
      ...(stored.savedAccountId == null ? {} : { bound: true }),
    };
  }

  function savedAccountUid(port) {
    const stored = repo.readPortAccount(port);
    return stored?.savedAccountId != null ? stored.accountUid : null;
  }

  const portSessions = new Map();
  function portCredentials(port) {
    const stored = repo.readPortAccount(port);
    if (!stored) {
      portSessions.delete(port);
      return null;
    }
    const { cipher, iv, accountUid, savedAccountId } = stored;
    const prior = portSessions.get(port);
    if (!prior || prior.cipher !== cipher || prior.iv !== iv || prior.savedAccountId !== savedAccountId) {
      const session = loadPortSession(stored);
      portSessions.set(port, { cipher, iv, savedAccountId, cookies: session.cookies });
    }
    return { accountUid, cookies: portSessions.get(port).cookies };
  }

  function cookiesFor(platform, accountUid) {
    const account = repo.findActiveAccount(platform, accountUid);
    if (!account) return null;
    return storedCookies(account.id);
  }

  function storedCookies(id) {
    const cred = repo.loadCredential(id);
    return cred ? decryptStoredCredential(cred) : null;
  }

  function decryptStoredCredential(cred) {
    try {
      return decryptCredential(credentialKey, cred);
    } catch {
      return null;
    }
  }

  // 端口资格核验的会话校验注入面（r5 B1）：资格探测＝既有权威会话校验（PROTOCOLS.P.verify）
  // 经指定 egress 发起。仅 P（端口池只服务 P，D/Y 无池链路）；Cookie 有效性判定不在此复制——
  // 与登录、verifyStored 共用会话身份核验。
  function verifySession({ accountUid, cookies, egress }) {
    return PROTOCOLS.P.verify({
      baseUrl: baseUrlFor('P'), cookies, uid: accountUid, egress, request, timeoutMs: ACCOUNT_SESSION_TIMEOUT_MS,
    });
  }

  // 812 失效事实单点（M5）：refresh 在线核验观察到 requires_login 时经此登记——
  // 会话失效与失效事实只在 login 域发布（refresh 不自发布 812）。
  // accountUid＝发出请求的授权账号；调用方未知时省略，落盘后即平台级失效事实。
  function markSessionInvalid(platform, accountUid) {
    storedSessions.forgetVerified(platform, accountUid);
    if (accountUid == null || holdsSession(platform, accountUid)) invalidateSession(platform);
    publish({ type: 'login_invalidated', platform, accountUid });
  }

  // 1097：停用账号的本地会话失效（凭据/状态移除在 repository；不触远端）。
  // 账号作用域（二审 r4 D3）：仅当当前会话正属于被停用账号时才失效——同平台另一账号的
  // 会话不受牵连；无会话时无需动作（无凭据可失效）。
  function disableAccount(platform, { id, accountUid }) {
    const ports = repo.disableAccount(id);
    // 端口并发验证要等站点返回 UID，停用只阻止该 UID 的迟到结果重新激活。
    for (const flow of inflightByScope.values()) {
      if (flow.platform !== platform) continue;
      if (flow.port == null) failFlow(flow, 'account_disabled');
      else if (flow.status === 'verifying') flow.disabledUids.add(accountUid);
    }
    storedSessions.forgetVerified(platform, accountUid);
    if (holdsSession(platform, accountUid)) invalidateSession(platform);
    for (const port of ports) onPortChanged?.(port);
  }

  function hasVerifiedAccount(platform, accountUid) {
    return holdsSession(platform, accountUid) || storedSessions.hasVerifiedAccount(platform, accountUid);
  }

  // 当前会话是否正属于该账号（停用作用域与账号状态读面共用）。
  function holdsSession(platform, accountUid) {
    return sessionAccountUid(platform) === accountUid;
  }

  function bindPort(port, platform, accountUid, notify = true) {
    if (exiting || inflightByScope.has(port)) throw conflict('login_in_progress');
    withTransaction(db, () => {
      const account = repo.findActiveAccount(platform, accountUid);
      if (!account) throw notFound('account_not_found');
      if (!storedCookies(account.id)) throw conflict('no_credential');
      if (!repo.bindPortAccount(port, account)) throw conflict('port_account_occupied');
    });
    if (notify) onPortChanged?.(port);
    return { bound: true };
  }

  function logoutPort(port, platform, accountUid) {
    if (accountUid === undefined) {
      if (savedAccountUid(port) !== null) throw conflict('port_account_changed');
      repo.deletePortAccount(port);
    } else {
      const account = repo.findActiveAccount(platform, accountUid);
      if (!account || !repo.deletePortAccount(port, account.id)) throw conflict('port_account_changed');
    }
    cancelPortLogin(port);
    onPortChanged?.(port);
  }

  function cancelPortLogin(port) {
    const flow = inflightByScope.get(port);
    if (flow) failFlow(flow, 'logged_out');
  }

  // 1105/S12: cancel imports and reject new launches. System browser windows belong to the user.
  function shutdown() {
    exiting = true;
    for (const flow of inflightByScope.values()) failFlow(flow, 'app_exit');
  }

  const storedSessions = createStoredSessionVerifier({
    repo, credentialKey, now, publish, lapseOf, markSessionInvalid, isExiting: () => exiting,
    verify: verifyAccountSession,
  });

  return {
    verifyStored: storedSessions.verifyStored, verifyStoredAccount: storedSessions.verifyStoredAccount,
    restorePlatformSessions: storedSessions.restorePlatformSessions,
    startLogin, importCookie, bindPort, logoutPort, cancelPortLogin, reopenFlow, cancelBrowserLogin,
    readPortAccount, savedAccountUid, portCredentials,
    disableAccount, hasVerifiedAccount, cookiesFor, markSessionInvalid, verifySession, shutdown,
  };
}
