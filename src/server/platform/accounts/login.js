// P/D 登录与 Pixiv 辅助登录（S08-3/Pixiv seq 1098、S08-3 seq 1099、G16 seq 1044、GM-134 seq 812）。
// 方案卷一 §1.1 / §2.4 / §3.1：
// - 受控浏览器机制＝[选择]5：puppeteer-core 连本机已装 Chrome/Edge，专用 user-data-dir 开受控窗口，
//   完成后经 CDP 读会话 Cookie 并校验；禁手贴 Cookie（1098）。窗口内页面请求由浏览器进程发出，
//   不经 http-get（§1.4 第 5 点）；程序侧此后一切业务请求都走 http-get。
// - 凭据加密密钥 credentialKey 由组合根注入（§2.4，[选择]6）；落盘仅密文（1098 (3)）。
// - 失效/恢复是进程内事实（§3.2）：失效经 publish 回调发布（812；展示面 B08）；
//   恢复事件的消费位在 sessions.js（813；消费方 B06 RUN-04）。
// - 只有 P/D 有登录（1044）：Y 无登录入口；同平台在途流程去重（§3.1）。
// browserLauncher 为可注入依赖（组合根注入模式，§1.2 纪律 2）：生产缺省＝puppeteer 实现；
// 测试注入替身打开本地假站点（真实 socket）驱动同一条提取→校验→保存→激活链，不 mock http-get。

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { httpGet } from '../http-get.js';
import { activateSession, invalidateSession, sessionAccountUid } from '../sessions.js';

// 站点登录/验证协议（登录域职责，与适配器取数协议分离；§11 行 1—3）。
const PROTOCOLS = {
  P: {
    // 登录完成后窗口落在 /users/<uid>；校验＝带 Cookie 取该 uid 的 profile，
    // 响应身份头与 uid 一致才通过（§11 行 1「UID 不匹配→200 但身份异」）。
    loginPath: '/login.php',
    uidFromPath(url) {
      const m = /\/users\/(\d+)/.exec(url);
      return m ? m[1] : null;
    },
    verifyPath(uid) {
      return `/ajax/user/${uid}/profile`;
    },
    // 返回 { ok, uid?, username?, reason?, res? }；无 Cookie→requires-login（x-requires-login:1）。
    // egress（r5 B1）：端口资格核验经指定出口通道发起同一校验，不建第二套会话判定。
    async verify({ baseUrl, cookies, uid, egress }) {
      const res = await httpGet(`${baseUrl}${this.verifyPath(uid)}`, {
        timeoutMs: 5000,
        headers: cookies ? { cookie: cookies } : undefined,
        egress,
      });
      if (res.errorKind) return { ok: false, reason: res.errorKind };
      if (res.headers.requiresLogin) return { ok: false, reason: 'requires_login' };
      if (res.status !== 200) return { ok: false, reason: `status_${res.status}` };
      const headerUid = res.headers.accountUid;
      if (!headerUid || headerUid !== uid) return { ok: false, reason: 'identity_mismatch' };
      return { ok: true, uid, username: headerUid };
    },
  },
  D: {
    loginPath: '/login',
    uidFromPath() {
      return null; // D 校验走 /profile.json 自带身份，不需从 URL 提取 uid。
    },
    verifyPath() {
      return '/profile.json';
    },
    async verify({ baseUrl, cookies }) {
      const res = await httpGet(`${baseUrl}${this.verifyPath()}`, {
        timeoutMs: 5000,
        headers: cookies ? { cookie: cookies } : undefined,
      });
      if (res.errorKind) return { ok: false, reason: res.errorKind };
      if (res.status === 401) return { ok: false, reason: 'requires_login' };
      if (res.status !== 200) return { ok: false, reason: `status_${res.status}` };
      let identity = null;
      try {
        identity = JSON.parse(res.body);
      } catch {
        return { ok: false, reason: 'identity_mismatch' };
      }
      if (!identity || typeof identity.id !== 'string' || !identity.id || typeof identity.name !== 'string') {
        return { ok: false, reason: 'identity_mismatch' };
      }
      return { ok: true, uid: identity.id, username: identity.name };
    },
  },
};

// [选择]5 生产缺省 launcher：本机已装 Chrome/Edge，专用 user-data-dir；返回 { cookies(), pageUrl(), close() }。
const CHROME_CANDIDATES = [
  String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`,
  String.raw`C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`,
  String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
  String.raw`C:\Program Files\Microsoft\Edge\Application\msedge.exe`,
];

async function puppeteerLauncher({ loginUrl, userDataDir }) {
  const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!executablePath) {
    const err = new Error('browser_not_found');
    err.code = 'BROWSER_NOT_FOUND';
    throw err;
  }
  const puppeteer = await import('puppeteer-core');
  const browser = await puppeteer.launch({
    executablePath,
    headless: false,
    userDataDir,
    defaultViewport: null,
  });
  const pages = await browser.pages();
  const page = pages[0] ?? (await browser.newPage());
  await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
  return {
    async cookies() {
      return (await page.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
    },
    async pageUrl() {
      return page.url();
    },
    async close() {
      await browser.close();
    },
  };
}

function encryptCredential(credentialKey, plaintext) {
  const key = crypto.createHash('sha256').update(credentialKey, 'utf8').digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return { cipher: Buffer.concat([enc, cipher.getAuthTag()]).toString('base64'), iv: iv.toString('base64') };
}

function decryptCredential(credentialKey, { cipher, iv }) {
  const key = crypto.createHash('sha256').update(credentialKey, 'utf8').digest();
  const raw = Buffer.from(cipher, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(raw.subarray(raw.length - 16));
  return Buffer.concat([decipher.update(raw.subarray(0, raw.length - 16)), decipher.final()]).toString('utf8');
}

export function createAccountLogin({ db, repo, credentialKey, publish, now = Date.now, browserLauncher = puppeteerLauncher, dataDir, pollMs = 1500, onBound } = { }) {
  const flows = new Map(); // flowId -> flow（在途流程；成功/失败后保留供查询）
  const inflightByPlatform = new Map(); // platform -> flowId（§3.1 同平台在途去重）

  function baseUrlFor(platform) {
    // target_domain 存完整 origin（含 scheme），直接拼路径。
    const row = db.prepare('SELECT target_domain FROM source_adapter WHERE source = ?').get(platform);
    return row?.target_domain ?? null;
  }

  // seq 1098 (1)(2)/1099：发起登录（受控窗口），返回流程句柄；同平台在途返回既有流程。
  // Y 无登录（1044）：入口只在 P/D（routes 校验），此处只接受协议表中存在的平台。
  function startLogin(platform) {
    const protocol = PROTOCOLS[platform];
    if (!protocol) {
      const err = new Error('no_login_for_platform');
      err.status = 400;
      throw err;
    }
    const existing = inflightByPlatform.get(platform);
    if (existing) return getFlow(existing);
    if (!credentialKey) {
      const flow = { flowId: nextFlowId(), platform, status: 'failed', reason: 'credential_key_missing' };
      flows.set(flow.flowId, flow);
      return snapshot(flow);
    }
    const flowId = nextFlowId();
    const flow = { flowId, platform, status: 'awaiting', reason: null };
    flows.set(flowId, flow);
    inflightByPlatform.set(platform, flowId);
    runFlow(flow, protocol);
    return snapshot(flow);
  }

  function nextFlowId() {
    return `login-${now()}-${flows.size + 1}`;
  }

  async function runFlow(flow, protocol) {
    const baseUrl = baseUrlFor(flow.platform);
    const userDataDir = path.join(dataDir, 'browser', flow.platform);
    try {
      const handle = await browserLauncher({
        platform: flow.platform,
        loginUrl: `${baseUrl}${protocol.loginPath}`,
        userDataDir,
      });
      flow.handle = handle;
      // 自动提取并验证（1098 (2)）：轮询窗口 Cookie 与落点 URL，提取到稳定身份即校验；
      // 全程无手贴 Cookie 步骤。
      const poll = setInterval(async () => {
        if (flow.status !== 'awaiting') {
          clearInterval(poll);
          return;
        }
        try {
          const cookies = await handle.cookies();
          const uid = protocol.uidFromPath(await handle.pageUrl());
          if (!cookies || (protocol === PROTOCOLS.P && !uid)) return; // 登录未完成，继续等
          flow.status = 'verifying';
          const verdict = await protocol.verify({ baseUrl, cookies, uid });
          if (verdict.ok) {
            await completeLogin(flow, { cookies, uid: verdict.uid, username: verdict.username });
          } else if (verdict.reason === 'requires_login' || verdict.reason === 'identity_mismatch') {
            // 窗口会话无效/身份异：回到等待（用户可能在窗口继续操作），不吞失败——最终由用户关闭/停用收口。
            flow.status = 'awaiting';
          } else {
            failFlow(flow, verdict.reason);
          }
        } catch (err) {
          failFlow(flow, err.code === 'BROWSER_NOT_FOUND' ? 'browser_not_found' : 'verify_failed');
        }
      }, pollMs);
      flow.poll = poll;
    } catch (err) {
      failFlow(flow, err.code === 'BROWSER_NOT_FOUND' ? 'browser_not_found' : 'browser_launch_failed');
    }
  }

  async function completeLogin(flow, { cookies, uid, username }) {
    clearInterval(flow.poll);
    flow.poll = null;
    const accountId = repo.upsertAccount({
      platform: flow.platform,
      accountUid: uid,
      platformUsername: username,
      now: now(),
    });
    // 加密保存（1098 (3)）：仅密文落盘。
    repo.saveCredential(accountId, { ...encryptCredential(credentialKey, cookies), now: now() });
    const outcome = activateSession({
      platform: flow.platform,
      accountUid: uid,
      username,
      cookies,
      activatedAt: now(),
    });
    if (outcome === 'recovered') {
      // 812/§1.3：恢复事实经 publish 发布（展示面 B08）；任务恢复触发位在 sessions.js（813）。
      publish({ type: 'login_restored', platform: flow.platform });
    }
    flow.status = 'success';
    flow.reason = null;
    inflightByPlatform.delete(flow.platform);
    if (flow.handle) {
      await flow.handle.close();
      flow.handle = null;
    }
    // 594 绑定完成回调（组合根注入）：触发历史补捞；错误由注入方自理，不回写流程状态
    //（登录已成功，补捞失败交既有退避/重试，不虚报也不阻断登录结果）。
    if (onBound) {
      void Promise.resolve()
        .then(() => onBound({ platform: flow.platform, accountUid: uid, username }))
        .catch(() => {});
    }
  }

  function failFlow(flow, reason) {
    if (flow.poll) {
      clearInterval(flow.poll);
      flow.poll = null;
    }
    flow.status = 'failed';
    flow.reason = reason;
    inflightByPlatform.delete(flow.platform);
    if (flow.handle) {
      flow.handle.close().catch(() => {});
      flow.handle = null;
    }
  }

  function getFlow(flowId) {
    const flow = flows.get(flowId);
    return flow ? snapshot(flow) : null;
  }

  function snapshot(flow) {
    return { flowId: flow.flowId, platform: flow.platform, status: flow.status, reason: flow.reason };
  }

  // 存储凭据的在线核验（复用路径；M5 refresh 逐账号核验也经此）：
  // 通过→激活（恢复时发布恢复事实）；requires_login→失效事实（812）＋会话失效。
  async function verifyStored(platform) {
    const account = db
      .prepare(
        `SELECT a.id, a.account_uid, a.platform_username
           FROM platform_account a
          WHERE a.platform = ? AND a.status = 'active'`,
      )
      .get(platform);
    if (!account) return { ok: false, reason: 'no_account' };
    const cred = repo.loadCredential(account.id);
    if (!cred) return { ok: false, reason: 'no_credential' };
    let cookies;
    try {
      cookies = decryptCredential(credentialKey, cred);
    } catch {
      invalidateSession(platform);
      publish({ type: 'login_invalidated', platform });
      return { ok: false, reason: 'credential_unreadable' };
    }
    const protocol = PROTOCOLS[platform];
    const verdict = await protocol.verify({ baseUrl: baseUrlFor(platform), cookies, uid: account.account_uid });
    if (verdict.ok) {
      const outcome = activateSession({
        platform,
        accountUid: verdict.uid,
        username: verdict.username,
        cookies,
        activatedAt: now(),
      });
      if (outcome === 'recovered') publish({ type: 'login_restored', platform });
      return { ok: true };
    }
    if (verdict.reason === 'requires_login') {
      // 812：实际登录状态失效→失效事实；展示面 B08（接缝，本批只落事实层）。
      invalidateSession(platform);
      publish({ type: 'login_invalidated', platform });
    }
    return { ok: false, reason: verdict.reason };
  }

  // M5 refresh 逐账号核验的凭据读取面：解密该账号已存 Cookie；无凭据/不可读→null
  //（有效性由 refresh 的实际请求结果判定，不在此预检——不对上层已保证的事实重复校验）。
  function cookiesFor(platform, accountUid) {
    const account = db
      .prepare(
        `SELECT id FROM platform_account
          WHERE platform = ? AND account_uid = ? AND status = 'active'`,
      )
      .get(platform, accountUid);
    if (!account) return null;
    const cred = repo.loadCredential(account.id);
    if (!cred) return null;
    try {
      return decryptCredential(credentialKey, cred);
    } catch {
      return null;
    }
  }

  // 端口资格核验的会话校验注入面（r5 B1）：资格探测＝既有权威会话校验（PROTOCOLS.P.verify）
  // 经指定 egress 发起。仅 P（端口池只服务 P，D/Y 无池链路）；Cookie 有效性判定不在此复制——
  // requires-login 头、身份头核对与登录/verifyStored 完全同一路径，单一权威实现。
  function verifySession({ accountUid, cookies, egress }) {
    return PROTOCOLS.P.verify({ baseUrl: baseUrlFor('P'), cookies, uid: accountUid, egress });
  }

  // 812 失效事实单点（M5）：refresh 在线核验观察到 requires_login 时经此登记——
  // 会话失效与失效事实只在 login 域发布（refresh 不自发布 812）。
  function markSessionInvalid(platform) {
    invalidateSession(platform);
    publish({ type: 'login_invalidated', platform });
  }

  // 1097：停用账号的本地会话失效（凭据/状态移除在 repository；不触远端）。
  // 账号作用域（二审 r4 D3）：仅当当前会话正属于被停用账号时才失效——同平台另一账号的
  // 会话不受牵连；无会话时无需动作（无凭据可失效）。
  function sessionDisabled(platform, accountUid) {
    if (sessionAccountUid(platform) === accountUid) invalidateSession(platform);
  }

  // 停用时终止该平台在途登录流程（本地动作，不触远端）。
  function cancelFlow(platform) {
    const flowId = inflightByPlatform.get(platform);
    if (flowId) failFlow(flows.get(flowId), 'account_disabled');
  }

  return { startLogin, getFlow, verifyStored, sessionDisabled, cancelFlow, cookiesFor, markSessionInvalid, verifySession };
}
