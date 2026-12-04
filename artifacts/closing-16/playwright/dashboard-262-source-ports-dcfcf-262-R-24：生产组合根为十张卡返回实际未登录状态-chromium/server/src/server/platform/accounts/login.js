// P/D 登录与 Pixiv 辅助登录（S08-3/Pixiv seq 1098、S08-3 seq 1099、G16 seq 1044、GM-134 seq 812）。
// 方案卷一 §1.1 / §2.4 / §3.1：
// - 受控浏览器机制＝[选择]5：puppeteer-core 连本机已装 Chrome/Edge，专用 user-data-dir 开受控窗口，
//   完成后经 CDP 读会话 Cookie 并校验；Pixiv 禁手贴 Cookie（1098）。窗口内页面请求由浏览器进程发出，
//   不经 http-get（§1.4 第 5 点）；程序侧此后一切业务请求都走 http-get。
// - 凭据加密密钥 credentialKey 由组合根注入（§2.4，[选择]6）；落盘仅密文（1098 (3)）。
// - 失效/恢复是进程内事实（§3.2）：失效经 publish 回调发布（812；展示面 B08）；
//   恢复事件的消费位在 sessions.js（813；消费方 B06 RUN-04）。
// - 账号设置继续只登录 P/D（1044）。R-24 的受控窗口可按 P/Y/D 端口独立登录。
// browserLauncher 为可注入依赖（组合根注入模式，§1.2 纪律 2）：生产缺省＝puppeteer 实现；
// 测试注入替身打开本地假站点（真实 socket）驱动同一条提取→校验→保存→激活链，不 mock http-get。

import path from 'node:path';
import { withTransaction } from '../../db.js';
import { badRequest, conflict, notFound } from '../../errors.js';
import { httpGet } from '../http-get.js';
import { activateSession, invalidateSession, sessionAccountUid } from '../sessions.js';
import { decryptCredential, encryptCredential } from './credential-cipher.js';
import { puppeteerLauncher } from './browser.js';
import { readDanbooruCookie, verifyDanbooruSession } from './danbooru-session.js';
import { pixivSessionUid, verifyPixivSession } from './pixiv-session.js';

// 站点登录/验证协议（登录域职责，与适配器取数协议分离；§11 行 1—3）。
const PROTOCOLS = {
  P: {
    loginPath: '/login.php',
    verify: (input) => verifyPixivSession({ request: httpGet, ...input }),
  },
  D: {
    loginPath: '/login',
    verify: (input) => verifyDanbooruSession({ request: httpGet, ...input }),
  },
  Y: {
    loginPath: '/user/login',
    async verify({ handle }) {
      const details = await handle.accountDetails();
      return details?.uid && details.username
        ? { ok: true, uid: details.uid, username: details.username, email: details.email }
        : { ok: false, reason: 'requires_login' };
    },
  },
};

export function createAccountLogin({ db, repo, credentialKey, publish, now = Date.now, browserLauncher = puppeteerLauncher, dataDir, pollMs = 1500, onBound, request = httpGet, lapseOf } = { }) {
  // @state-holder login-flows — 本进程拉起的受控登录流程、同一平台或端口在途去重与退出标志。
  const flows = new Map(); // flowId -> flow（在途流程；成功/失败后保留供查询）
  const inflightByScope = new Map();
  let exiting = false; // 1105：退出清理期间及完成后不再拉起窗口；清理失败即复位

  function baseUrlFor(platform) {
    // target_domain 存完整 origin（含 scheme），直接拼路径。
    const row = db.prepare('SELECT target_domain FROM source_adapter WHERE source = ?').get(platform);
    return row?.target_domain ?? null;
  }

  // seq 1098 (1)(2)/1099：发起登录（受控窗口），返回流程句柄；同平台在途返回既有流程。
  // R-24 端口登录在同一端口去重；设置面仍按平台去重。
  function startLogin(platform, port, proxyPort = port) {
    const protocol = PROTOCOLS[platform];
    if (!Object.hasOwn(PROTOCOLS, platform) || (platform === 'Y' && port == null)) {
      const err = new Error('no_login_for_platform');
      err.status = 400;
      throw err;
    }
    // 退出清理等待窗口关闭期间服务仍在监听，此时的发起请求须拒绝。
    if (exiting) throw Object.assign(new Error('app_exiting'), { status: 503 });
    const scope = port ?? platform;
    const existing = inflightByScope.get(scope);
    if (existing) {
      if (!existing.flowId) throw conflict('login_in_progress');
      return snapshot(existing);
    }
    if (!credentialKey) {
      const flow = { flowId: nextFlowId(), platform, status: 'failed', reason: 'credential_key_missing' };
      flows.set(flow.flowId, flow);
      return snapshot(flow);
    }
    const flowId = nextFlowId();
    const baseUrl = baseUrlFor(platform);
    const loginUrl = `${baseUrl}${protocol.loginPath}`;
    const flow = { flowId, platform, port, proxyPort, loginUrl, status: 'awaiting', reason: null };
    flows.set(flowId, flow);
    inflightByScope.set(scope, flow);
    runFlow(flow, protocol, baseUrl);
    return snapshot(flow);
  }

  async function importCookie(platform, value, port, proxyPort = port) {
    if (platform !== 'D') throw badRequest('cookie_import_not_supported');
    const cookies = readDanbooruCookie(value);
    if (exiting) throw Object.assign(new Error('app_exiting'), { status: 503 });
    const scope = port ?? platform;
    if (inflightByScope.has(scope)) throw conflict('login_in_progress');
    if (!credentialKey) return { status: 'failed', reason: 'credential_key_missing' };
    const flow = { platform, port, status: 'verifying', reason: null };
    inflightByScope.set(scope, flow);
    try {
      const verdict = await PROTOCOLS.D.verify({ baseUrl: baseUrlFor(platform), cookies, egress: portEgress(proxyPort), request });
      if (flow.status === 'failed') return snapshot(flow);
      if (!verdict.ok) failFlow(flow, verdict.reason);
      else {
        if (port == null) savePlatformSession(platform, cookies, verdict);
        else savePortSession(port, cookies, verdict);
        await finishLogin(flow);
      }
    } catch {
      if (flow.status !== 'failed') failFlow(flow, 'verify_failed');
    }
    return snapshot(flow);
  }

  function portEgress(port) {
    return port == null ? undefined : { kind: 'port', port };
  }

  function nextFlowId() {
    return `login-${now()}-${flows.size + 1}`;
  }

  async function runFlow(flow, protocol, baseUrl) {
    const userDataDir = path.join(dataDir, 'browser', String(flow.port ?? flow.platform));
    const egress = portEgress(flow.proxyPort);
    try {
      flow.launch = browserLauncher({
        platform: flow.platform,
        loginUrl: flow.loginUrl,
        userDataDir,
        port: flow.proxyPort,
      });
      const handle = await flow.launch;
      // 启动期间流程已收口（停用/退出）：窗口由收口方关闭，不再轮询。
      if (flow.status !== 'awaiting') return;
      // 自动提取并验证（1098 (2)）：轮询站点 Cookie，提取到会话后联机校验；
      // 全程无手贴 Cookie 步骤。
      const interactivePixivPort = flow.platform === 'P' && flow.proxyPort != null;
      // 代理口的登录首页是完整 HTML。人工登录单独给建连和正文读取消耗留出时间。
      const timeoutMs = interactivePixivPort ? 15000 : undefined;
      let retryTimeout = interactivePixivPort;
      const poll = async () => {
        flow.poll = null;
        try {
          const cookies = await handle.cookies();
          const uid = flow.platform === 'P' ? pixivSessionUid(cookies) : null;
          // 流程已收口（停用/退出）：迟到的读取与校验结果一律丢弃。
          if (flow.status === 'failed') return;
          if (!cookies || (flow.platform === 'P' && !uid)) return; // 登录未完成，继续等
          flow.status = 'verifying';
          const verdict = await protocol.verify({
            baseUrl, cookies, uid, egress, handle, request, timeoutMs,
            readBrowserHomepage: interactivePixivPort ? handle.readPixivHomepage : undefined,
          });
          if (flow.status === 'failed') return;
          if (verdict.ok) {
            if (flow.port != null) {
              await completePortLogin(flow, cookies, verdict, handle);
            } else {
              savePlatformSession(flow.platform, cookies, verdict);
              await finishLogin(flow);
            }
          } else if (verdict.reason === 'timeout' && retryTimeout) {
            // 仍用同一浏览器和端口重试一次，保留用户刚完成的登录。
            retryTimeout = false;
            flow.status = 'awaiting';
          } else if (verdict.reason === 'requires_login' || verdict.reason === 'identity_mismatch') {
            // 窗口会话无效/身份异：回到等待（用户可能在窗口继续操作），不吞失败——最终由用户关闭/停用收口。
            flow.status = 'awaiting';
          } else {
            failFlow(flow, verdict.reason);
          }
        } catch (err) {
          failFlow(flow, err.code === 'BROWSER_NOT_FOUND' ? 'browser_not_found' : 'verify_failed');
        } finally {
          if (flow.status === 'awaiting') flow.poll = setTimeout(poll, pollMs);
        }
      };
      flow.poll = setTimeout(poll, pollMs);
    } catch (err) {
      failFlow(flow, err.code === 'BROWSER_NOT_FOUND' ? 'browser_not_found' : 'browser_launch_failed');
    }
  }

  async function completePortLogin(flow, cookies, verdict, handle) {
    const details = flow.platform === 'Y' ? verdict : await handle.accountDetails(verdict.uid).catch(() => null);
    if (flow.status === 'failed') return;
    const account = details?.uid === verdict.uid ? details : null;
    savePortSession(flow.port, cookies, {
      uid: verdict.uid,
      username: account?.username || verdict.username,
      email: account?.email ?? null,
    });
    await finishLogin(flow);
  }

  function savePortSession(port, cookies, { uid, username, email = null }) {
    repo.savePortAccount({ port, accountUid: uid, username, email, ...encryptCredential(credentialKey, cookies) });
  }

  function savePlatformSession(platform, cookies, { uid, username }) {
    const timestamp = now();
    withTransaction(db, () => {
      const accountId = repo.upsertAccount({
        platform,
        accountUid: uid,
        platformUsername: username,
        now: timestamp,
      });
      repo.saveCredential(accountId, { ...encryptCredential(credentialKey, cookies), now: timestamp });
    });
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
        .then(() => onBound({ platform, accountUid: uid, username }))
        .catch(() => {});
    }
  }

  async function finishLogin(flow) {
    flow.status = 'success';
    flow.reason = null;
    inflightByScope.delete(flow.port ?? flow.platform);
    await closeBrowser(flow);
  }

  // 一个流程的受控窗口同时只有一次关闭在途，成功、失败、停用与退出清理等同一个完成事实；
  // 关闭失败不留作结果，下一次收口（含再次退出）重新关。
  // 启动中的窗口等启动完成再关；启动器取得浏览器后才失败的，错误带回可关闭的 handle。
  function closeBrowser(flow) {
    flow.closing ??= (async () => {
      const handle = await Promise.resolve(flow.launch).catch((err) => err.handle);
      await handle?.close();
    })().catch((err) => {
      flow.closing = null;
      throw err;
    });
    return flow.closing;
  }

  function failFlow(flow, reason) {
    if (flow.poll) {
      clearTimeout(flow.poll);
      flow.poll = null;
    }
    flow.status = 'failed';
    flow.reason = reason;
    // 已收口流程迟到的失败不得摘掉同平台的新流程。
    const scope = flow.port ?? flow.platform;
    if (inflightByScope.get(scope) === flow) inflightByScope.delete(scope);
    closeBrowser(flow).catch(() => {});
  }

  async function reopenFlow(flowId) {
    const flow = flows.get(flowId);
    if (!flow) throw notFound('not_found');
    const handle = await flow.launch;
    if (flow.status !== 'awaiting' && flow.status !== 'verifying') throw conflict('login_finished');
    await handle.reopen();
  }

  function getFlow(flowId) {
    const flow = flows.get(flowId);
    return flow ? snapshot(flow) : null;
  }

  function snapshot(flow) {
    const { flowId, platform, status, reason, loginUrl } = flow;
    return { flowId, platform, status, reason, loginUrl };
  }

  // 存储凭据的在线核验（复用路径；M5 refresh 逐账号核验也经此）：
  // 通过→激活（恢复时发布恢复事实）；requires_login→失效事实（812）＋会话失效。
  async function verifyStored(platform) {
    let result = { ok: false, reason: 'no_credential' };
    for (const account of repo.listStoredAccounts(platform)) {
      result = await verifyStoredAccount(platform, account);
      if (result.ok || result.reason === 'verification_interrupted') break;
    }
    return result;
  }

  async function verifyStoredAccount(platform, { id, accountUid }) {
    const cred = repo.loadCredential(id);
    if (!cred) return { ok: false, reason: 'no_credential' };
    let cookies;
    try {
      cookies = decryptCredential(credentialKey, cred);
    } catch {
      markSessionInvalid(platform, accountUid);
      return { ok: false, reason: 'credential_unreadable' };
    }
    const protocol = PROTOCOLS[platform];
    const activeUid = sessionAccountUid(platform);
    const verdict = await protocol.verify({ baseUrl: baseUrlFor(platform), cookies, uid: accountUid });
    if (exiting || sessionAccountUid(platform) !== activeUid) {
      return { ok: false, reason: 'verification_interrupted' };
    }
    if (repo.loadCredential(id)?.iv !== cred.iv) return { ok: false, reason: 'credential_changed' };
    if (verdict.ok && verdict.uid !== accountUid) return { ok: false, reason: 'identity_mismatch' };
    if (verdict.ok) {
      const outcome = activateSession({
        platform,
        accountUid: verdict.uid,
        username: verdict.username,
        cookies,
        activatedAt: now(),
      });
      if (outcome === 'recovered' || lapseOf?.(platform, verdict.uid)) {
        publish({ type: 'login_restored', platform, accountUid: verdict.uid });
      }
      return { ok: true };
    }
    if (verdict.reason === 'requires_login') {
      // 812：实际登录状态失效→失效事实；展示面 B08（接缝，本批只落事实层）。
      markSessionInvalid(platform, accountUid);
    }
    return { ok: false, reason: verdict.reason };
  }

  async function restorePlatformSessions() {
    const platforms = new Set(repo.listAccounts().map(({ platform }) => platform));
    const results = await Promise.allSettled([...platforms].map(verifyStored));
    const failure = results.find(({ status }) => status === 'rejected');
    if (failure) throw failure.reason;
  }

  function readPortAccount(port) {
    const stored = repo.readPortAccount(port);
    if (!stored) return null;
    const { cipher, iv, note, ...identity } = stored;
    try {
      decryptCredential(credentialKey, { cipher, iv });
    } catch {
      return null;
    }
    return { ...identity, ...(note === null ? {} : { note }) };
  }

  function cookiesFor(platform, accountUid) {
    const account = repo.findActiveAccount(platform, accountUid);
    if (!account) return null;
    return storedCookies(account.id);
  }

  function storedCookies(id) {
    const cred = repo.loadCredential(id);
    if (!cred) return null;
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
    return PROTOCOLS.P.verify({ baseUrl: baseUrlFor('P'), cookies, uid: accountUid, egress });
  }

  // 812 失效事实单点（M5）：refresh 在线核验观察到 requires_login 时经此登记——
  // 会话失效与失效事实只在 login 域发布（refresh 不自发布 812）。
  // accountUid＝发出请求的授权账号；调用方未知时省略，落盘后即平台级失效事实。
  function markSessionInvalid(platform, accountUid) {
    if (accountUid == null || holdsSession(platform, accountUid)) invalidateSession(platform);
    publish({ type: 'login_invalidated', platform, accountUid });
  }

  // 1097：停用账号的本地会话失效（凭据/状态移除在 repository；不触远端）。
  // 账号作用域（二审 r4 D3）：仅当当前会话正属于被停用账号时才失效——同平台另一账号的
  // 会话不受牵连；无会话时无需动作（无凭据可失效）。
  function sessionDisabled(platform, accountUid) {
    if (holdsSession(platform, accountUid)) invalidateSession(platform);
  }

  // 当前会话是否正属于该账号（停用作用域与账号状态读面共用）。
  function holdsSession(platform, accountUid) {
    return sessionAccountUid(platform) === accountUid;
  }

  // 停用时终止该平台在途登录流程（本地动作，不触远端）。
  function cancelFlow(platform) {
    const flow = inflightByScope.get(platform);
    if (flow) failFlow(flow, 'account_disabled');
  }

  function bindPort(port, platform, accountUid) {
    if (exiting || inflightByScope.has(port)) throw conflict('login_in_progress');
    const account = repo.findActiveAccount(platform, accountUid);
    if (!account) throw notFound('account_not_found');
    if (!storedCookies(account.id)) throw conflict('no_credential');
    if (!repo.bindPortAccount(port, account)) throw conflict('port_account_occupied');
    return readPortAccount(port);
  }

  async function logoutPort(port, accountUid) {
    if (accountUid !== undefined && repo.readPortAccount(port)?.accountUid !== accountUid) {
      throw conflict('port_account_changed');
    }
    const flow = inflightByScope.get(port);
    repo.deletePortAccount(port);
    if (flow) {
      failFlow(flow, 'logged_out');
      await closeBrowser(flow);
    }
  }

  // 1105/S12：退出时结束在途登录，并等本应用拉起的受控浏览器全部关闭完成。
  // 关闭失败向上抛，退出链不报完成；本域回到可发起登录的状态。
  async function shutdown() {
    exiting = true;
    for (const flow of inflightByScope.values()) failFlow(flow, 'app_exit');
    try {
      await Promise.all([...flows.values()].map(closeBrowser));
    } catch (err) {
      exiting = false;
      throw err;
    }
  }

  return {
    startLogin, importCookie, bindPort, logoutPort, getFlow, reopenFlow, verifyStored, verifyStoredAccount,
    restorePlatformSessions, readPortAccount,
    sessionDisabled, holdsSession, cancelFlow, cookiesFor, markSessionInvalid, verifySession, shutdown,
  };
}
