import { readPixivBrowserHomepage } from './pixiv-browser-home.js';
import { pixivRequestHeaders } from '../pixiv-request-headers.js';

function readSelf(html) {
  const script = /<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!script) return null;
  try {
    const { props } = JSON.parse(script[1]);
    return JSON.parse(props.pageProps.serverSerializedPreloadedState).userData.self;
  } catch {
    return null;
  }
}

export function pixivSessionUid(cookies) {
  return sessionCookie(cookies)?.uid ?? null;
}

function sessionCookie(cookies) {
  return /(?:^|;\s*)PHPSESSID=(?<value>(?<uid>[1-9]\d*)_[^;]*)/.exec(cookies)?.groups;
}

function verifyIdentity(body, uid) {
  // A public profile can return 200 for any visitor. Only the signed-in homepage's self record proves the session.
  const self = readSelf(body);
  const accountUid = String(self?.userId ?? self?.id ?? '');
  if (!/^[1-9]\d*$/.test(accountUid)) return { ok: false, reason: 'requires_login' };
  if (accountUid !== uid) return { ok: false, reason: 'identity_mismatch' };
  const email = typeof self.email === 'string' ? self.email.trim() : '';
  return { ok: true, uid: accountUid, username: self.name || accountUid, ...(email ? { email } : {}) };
}

export async function verifyPixivSession({
  baseUrl, cookies, uid, egress, request, timeoutMs = 5000, readBrowserHomepage = readPixivBrowserHomepage,
}) {
  const homepage = new URL('/', baseUrl);
  const deadline = performance.now() + timeoutMs;
  const headers = pixivRequestHeaders(homepage, cookies);
  let res = await request(homepage.href, { timeoutMs, headers, egress, readErrorBody: false });
  if (egress && egress.kind !== 'direct' && !res.redirectedOffDomain
    && res.status === 403 && res.headers?.cfMitigated === 'challenge') {
    try {
      const remaining = Math.ceil(deadline - performance.now());
      if (remaining <= 0) return { ok: false, reason: 'browser_verification_timeout' };
      res = await readBrowserHomepage(homepage.href, { cookies, egress, timeoutMs: remaining });
    } catch (error) {
      return { ok: false, reason: error.name === 'TimeoutError' ? 'browser_verification_timeout' : 'browser_verification_failed' };
    }
  }
  if (res.errorKind) return {
    ok: false, reason: res.errorKind, connectionCode: res.connectionCode, proxyConnectStatus: res.proxyConnectStatus,
  };
  if (res.redirectedOffDomain || res.status === 401) return { ok: false, reason: 'requires_login' };
  if (res.headers?.cfMitigated === 'challenge') return { ok: false, reason: 'status_403' };
  if (res.status === 200) return verifyIdentity(res.body, uid);
  return { ok: false, reason: `status_${res.status}` };
}
