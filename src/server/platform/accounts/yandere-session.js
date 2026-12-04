function accountFields(html) {
  const fields = new Map();
  for (const [input] of html.matchAll(/<input\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
    const attrs = new Map([...input.matchAll(/\s([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
      .map(([, name, double, single, bare]) => [name.toLowerCase(), double ?? single ?? bare]));
    fields.set(attrs.get('name'), attrs.get('value'));
  }
  return fields;
}

export async function verifyYandereSession({ baseUrl, cookies, egress, request }) {
  const encoded = /(?:^|;\s*)user_info=([^;]+)/.exec(cookies)?.[1];
  let uid;
  try {
    uid = encoded && /^([1-9]\d*);/.exec(decodeURIComponent(encoded))?.[1];
  } catch {
    return { ok: false, reason: 'invalid_cookie' };
  }
  if (!uid) return { ok: false, reason: 'invalid_cookie' };
  const res = await request(`${baseUrl}/user/edit`, { headers: { cookie: cookies }, egress, includeSessionAccountUid: true });
  if (res.errorKind) return { ok: false, reason: res.errorKind };
  if (res.redirectedOffDomain || res.wrongEndpoint || res.status === 401) return { ok: false, reason: 'requires_login' };
  if (res.status !== 200) return { ok: false, reason: `status_${res.status}` };
  if (res.headers?.sessionAccountUid !== uid) return { ok: false, reason: 'identity_mismatch' };
  const fields = accountFields(res.body);
  const username = fields.get('user[name]');
  return username ? { ok: true, uid, username, email: fields.get('user[email]') || null }
    : { ok: false, reason: 'requires_login' };
}
