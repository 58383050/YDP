import { badRequest } from '../../errors.js';
import { firstPartyOrigin, firstPartySources } from '../firstparty.js';
import { readCookieHeader } from './cookie-header.js';
import { galleryBoorus, galleryBooruOrigin } from '../../../shared/gallery-booru.js';

const tokens = Object.freeze({
  BLUESKY: '应用密码（账号标识填登录邮箱或完整 handle）',
  MISSKEY: 'API Token', PAWOO: 'Access Token', SKEB: 'Bearer Token（只填令牌值）',
  TUMBLR: 'OAuth 1.0 Token 与 Token Secret，用空格分隔',
});

export const galleryFormats = Object.freeze(Object.fromEntries([...firstPartySources, ...galleryBoorus].map(platform =>
  [platform, galleryBooruOrigin(platform) ? '粘贴完整链接或 &api_key=…&user_id=…，也可分开填写' : tokens[platform] ?? 'Cookie 请求头或 Netscape cookies.txt'])));

function readCookies(platform, value) {
  const origin = firstPartyOrigin(platform);
  const domain = new URL(origin).hostname.replace(/^(www|space)\./, '');
  const entries = [];
  if (value.includes('\t')) {
    for (const line of value.split(/\r?\n/)) {
      const row = line.replace(/^#HttpOnly_/, '');
      if (!row || row.startsWith('#')) continue;
      const [host, , path, , expiry, name, content, ...extra] = row.split('\t');
      const site = host.replace(/^\./, '').toLowerCase();
      if (site !== domain && !site.endsWith(`.${domain}`) && !(platform === 'TWITTER' && (site === 'twitter.com' || site.endsWith('.twitter.com')))) continue;
      if (!path || !/^\d+$/.test(expiry) || (+expiry && +expiry * 1000 <= Date.now())) continue;
      if (!content || extra.length) continue;
      if (name.includes('=')) throw badRequest('invalid_cookie');
      entries.push(`${name}=${content}`);
    }
  } else {
    entries.push(...readCookieHeader(value).split('; '));
  }
  const cookies = Object.fromEntries(entries.map(pair => {
    const split = pair.indexOf('=');
    return [pair.slice(0, split), pair.slice(split + 1)];
  }));
  if (!Object.keys(cookies).length) throw badRequest('no_matching_cookie');
  return { domain, cookies };
}

export function galleryCredential(platform, accountUid, credential) {
  if (typeof platform !== 'string' || !Object.hasOwn(galleryFormats, platform) ||
      typeof credential !== 'string' || !credential.trim()) throw badRequest('invalid_gallery_account');
  let value = credential.trim();
  const origin = galleryBooruOrigin(platform);
  if (origin) {
    if (value.includes('=')) {
      const url = URL.parse(value);
      const host = new URL(origin).hostname;
      if (url && (url.protocol !== 'https:' || ![host, `www.${host}`, `api.${host}`].includes(url.hostname))) {
        throw badRequest('invalid_api_credentials');
      }
      const params = url ? url.searchParams : new URLSearchParams(value.replace(/^[?&]/, ''));
      if (params.getAll('api_key').length !== 1 || params.getAll('user_id').length !== 1 ||
          (accountUid && accountUid !== params.get('user_id'))) throw badRequest('invalid_api_credentials');
      accountUid = params.get('user_id');
      value = params.get('api_key');
    }
    if (typeof accountUid !== 'string' || !/^[1-9]\d{0,199}$/.test(accountUid) || !/^[\w.-]+$/.test(value)) throw badRequest('invalid_api_credentials');
    return { 'user-id': accountUid, 'api-key': value };
  }
  if (typeof accountUid !== 'string' || !/^\S{1,200}$/.test(accountUid)) throw badRequest('invalid_gallery_account');
  if (!tokens[platform]) return readCookies(platform, value);
  const parts = value.split(/\s+/);
  if (parts.length !== (platform === 'TUMBLR' ? 2 : 1)) throw badRequest('invalid_token');
  if (platform === 'BLUESKY') return { username: accountUid, password: value };
  if (parts[0] === 'cache' && ['TUMBLR', 'PAWOO'].includes(platform)) throw badRequest('invalid_token');
  if (platform === 'TUMBLR') return { 'access-token': parts[0], 'access-token-secret': parts[1] };
  return { 'access-token': value };
}
