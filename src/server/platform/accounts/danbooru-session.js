export async function verifyDanbooruSession({ baseUrl, cookies, egress, request, timeoutMs }) {
  const res = await request(`${baseUrl}/profile.json`, {
    timeoutMs,
    headers: { cookie: cookies },
    egress,
  });
  if (res.errorKind) return {
    ok: false, reason: res.errorKind, connectionCode: res.connectionCode, proxyConnectStatus: res.proxyConnectStatus,
  };
  if (res.status === 401) return { ok: false, reason: 'requires_login' };
  if (res.status !== 200) return { ok: false, reason: `status_${res.status}` };
  if (res.redirectedOffDomain || res.wrongEndpoint) return { ok: false, reason: 'identity_mismatch' };
  let identity;
  try {
    identity = JSON.parse(res.body);
  } catch {
    return { ok: false, reason: 'identity_mismatch' };
  }
  const id = identity?.id;
  if (id === null && identity.name === 'Anonymous' && identity.level === 0) {
    return { ok: false, reason: 'requires_login' };
  }
  const validId = typeof id === 'string' ? id.trim() !== '' : Number.isSafeInteger(id) && id > 0;
  if (!validId || typeof identity.name !== 'string' || !identity.name.trim() || identity.level === 0) {
    return { ok: false, reason: 'identity_mismatch' };
  }
  const email = typeof identity.email === 'string' ? identity.email.trim() : '';
  return { ok: true, uid: String(id), username: identity.name, ...(email ? { email } : {}) };
}
