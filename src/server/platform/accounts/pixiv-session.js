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
  return { ok: true, uid: accountUid, username: self.name || accountUid };
}

export async function verifyPixivSession({ baseUrl, cookies, uid, egress, request, readBrowserHomepage, timeoutMs = 5000 }) {
  const homepage = new URL('/', baseUrl);
  const res = await request(homepage.href, { timeoutMs, headers: { cookie: cookies }, egress });
  if (res.errorKind) return { ok: false, reason: res.errorKind };
  if (res.redirectedOffDomain || res.status === 401) return { ok: false, reason: 'requires_login' };
  if (res.status === 200) return verifyIdentity(res.body, uid);
  if (res.status === 403 && readBrowserHomepage) {
    const browser = await readBrowserHomepage(homepage.href).catch(() => null);
    const session = sessionCookie(cookies).value;
    if (browser?.status === 200
      && new URL(browser.url).origin === homepage.origin
      && sessionCookie(browser.cookiesBefore)?.value === session
      && sessionCookie(browser.cookiesAfter)?.value === session) {
      const verdict = verifyIdentity(browser.body, uid);
      if (verdict.ok) return verdict;
    }
  }
  return { ok: false, reason: `status_${res.status}` };
}
