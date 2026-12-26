import { firstPartyOrigin } from '../firstparty.js';
import { galleryBooruOrigin } from '../../../shared/gallery-booru.js';

const pages = Object.freeze({
  TWITTER: '/i/flow/login',
  BLUESKY: '/',
  SKEB: '/login',
  MISSKEY: '/auth/signin',
  PAWOO: '/auth/sign_in',
  ARTSTATION: '/users/sign_in',
  DEVIANTART: '/users/login',
  TUMBLR: '/login',
  NEWGROUNDS: '/passport',
  BILIBILI: 'https://passport.bilibili.com/login',
  WEIBO: 'https://passport.weibo.com/sso/signin',
  LOFTER: '/login',
});

export function galleryLoginUrl(platform) {
  const booru = galleryBooruOrigin(platform);
  if (booru) return `${booru}/index.php?page=account&s=${platform === 'R34' ? 'home' : 'login'}`;
  if (Object.hasOwn(pages, platform)) return new URL(pages[platform], firstPartyOrigin(platform)).href;
}
