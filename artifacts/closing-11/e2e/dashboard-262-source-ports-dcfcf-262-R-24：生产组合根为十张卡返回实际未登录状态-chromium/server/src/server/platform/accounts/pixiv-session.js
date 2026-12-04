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
  return /(?:^|;\s*)PHPSESSID=([1-9]\d*)_/.exec(cookies)?.[1] ?? null;
}

export async function verifyPixivSession({ baseUrl, cookies, uid, egress, request, timeoutMs = 5000 }) {
  const res = await request(new URL('/', baseUrl).href, {
    timeoutMs,
    headers: { cookie: cookies },
    egress,
  });
  if (res.errorKind) return { ok: false, reason: res.errorKind };
  if (res.redirectedOffDomain || res.status === 401) return { ok: false, reason: 'requires_login' };
  if (res.status !== 200) return { ok: false, reason: `status_${res.status}` };

  // A public profile can return 200 for any visitor. Only the signed-in homepage's self record proves the session.
  const self = readSelf(res.body);
  const accountUid = String(self?.userId ?? self?.id ?? '');
  if (!/^[1-9]\d*$/.test(accountUid)) return { ok: false, reason: 'requires_login' };
  if (accountUid !== uid) return { ok: false, reason: 'identity_mismatch' };
  return { ok: true, uid: accountUid, username: self.name || accountUid };
}
