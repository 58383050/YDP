import { badRequest } from '../../errors.js';

// Cookie 请求头使用 name=value 对。保留值中的 "=" 与浏览器常见 JSON 字符（如 g_state），拒绝多行头与控制字符。
const COOKIE_PAIR = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+=[\x21-\x3A\x3C-\x7E]*$/;

export function readCookieHeader(value) {
  if (typeof value !== 'string' || /[\r\n]/.test(value)) throw badRequest('invalid_cookie');
  const pairs = value.trim().replace(/^Cookie:\s*/i, '').split(';').map((pair) => pair.trim()).filter(Boolean);
  if (!pairs.length || !pairs.every((pair) => COOKIE_PAIR.test(pair))) throw badRequest('invalid_cookie');
  return pairs.join('; ');
}
