import { badRequest } from '../../errors.js';

// Cookie 请求头使用 name=value 对。保留值中的 "="，并拒绝多行头。
const COOKIE_PAIR = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+=(?:[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]*|"[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]*")$/;

export function readDanbooruCookie(value) {
  if (typeof value !== 'string' || /[\r\n]/.test(value)) throw badRequest('invalid_cookie');
  const pairs = value.trim().replace(/^Cookie:\s*/i, '').split(';').map((pair) => pair.trim());
  if (!pairs.every((pair) => COOKIE_PAIR.test(pair))) throw badRequest('invalid_cookie');
  return pairs.join('; ');
}

export async function verifyDanbooruSession({ baseUrl, cookies, egress, request }) {
  const res = await request(`${baseUrl}/profile.json`, {
    timeoutMs: 5000,
    headers: { cookie: cookies },
    egress,
  });
  if (res.errorKind) return { ok: false, reason: res.errorKind };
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
  return { ok: true, uid: String(id), username: identity.name };
}
