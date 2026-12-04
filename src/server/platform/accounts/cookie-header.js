import { badRequest } from '../../errors.js';

// Cookie 请求头使用 name=value 对。保留值中的 "="，并拒绝多行头。
const COOKIE_PAIR = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+=(?:[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]*|"[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]*")$/;

export function readCookieHeader(value) {
  if (typeof value !== 'string' || /[\r\n]/.test(value)) throw badRequest('invalid_cookie');
  const pairs = value.trim().replace(/^Cookie:\s*/i, '').split(';').map((pair) => pair.trim());
  if (!pairs.every((pair) => COOKIE_PAIR.test(pair))) throw badRequest('invalid_cookie');
  return pairs.join('; ');
}
