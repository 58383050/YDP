// B05 外链构造（方案 §5.5；seq 2／5／6 与 B05-R3 的唯一构造点，WW/LINK）。
// 两个只读事实分开、不得互相顶替：
//   siteOrigin      ＝卡片来源行的 siteOrigin（服务端由 source_adapter.target_domain 出料）——
//                     标签列表页与平台作品页的站点事实；
//   contentBacklink ＝该行 origin_url（内容回链，Y/D 常指 Pixiv，也可能为空）——只喂「原站链接」。
import { candidateProfile } from '../../shared/artist-profile.js';
import { galleryBooruOrigin, galleryBooruUrl } from '../../shared/gallery-booru.js';
import { displaySourceRow } from './source-display.js';

// 站别路径（原件 :9284／:9287 标签页；:5744／:5789＋:6480 作品页）。
const TAG_PATH = Object.freeze({
  Y: (tag) => `/post?tags=${tag}`,
  P: (tag) => `/tags/${tag}/artworks`,
  D: (tag) => `/posts?tags=${tag}`,
});
const POST_PATH = Object.freeze({ P: '/artworks/', Y: '/post/show/', D: '/posts/' });

// 平台站点 origin（展示来源行出料）；缺失 → null。
function siteOriginOf(card) {
  return displaySourceRow(card)?.siteOrigin ?? null;
}

// 标签列表页（B05-R3）：站点 origin＋站别路径＋转义后的标签（标签可能含空格/斜杠）。
export function tagHref(card, tag) {
  const row = displaySourceRow(card);
  if (tag && row?.siteOrigin && galleryBooruOrigin(row.source)) return galleryBooruUrl(row.source, tag);
  const path = TAG_PATH[row?.source];
  if (!row || !path || tag == null || tag === '') return null;
  return row.siteOrigin ? `${row.siteOrigin}${path(encodeURIComponent(tag))}` : null;
}

// 平台作品页（seq 2 乙段 / B05-R3）：站点 origin＋站别路径＋平台作品 ID。
export function postPageHref(card) {
  const row = displaySourceRow(card);
  if (row?.sourcePid && row.siteOrigin && galleryBooruOrigin(row.source)) return galleryBooruUrl(row.source, `id:${row.sourcePid}`);
  const path = POST_PATH[row?.source];
  if (!row || !path || row.sourcePid == null || row.sourcePid === '') return null;
  return row.siteOrigin ? `${row.siteOrigin}${path}${encodeURIComponent(row.sourcePid)}` : null;
}

// 内容回链直达（原站链接）：展示来源那一条有效来源行的 origin_url 原样（M2 语义不变）；
// 无回链（null/空串）一律 null——三类构造点对外只有「有 href／无 href」两态，不返回空串。
export function sourceWorkHref(card) {
  const href = displaySourceRow(card)?.originUrl ?? '';
  return href === '' ? null : href;
}

const SITE_NAMES = Object.freeze({
  'pixiv.net': 'Pixiv', 'yande.re': 'Yande.re', 'danbooru.donmai.us': 'Danbooru',
  'gelbooru.com': 'Gelbooru', 'rule34.xxx': 'Rule34',
});

// 回链可能与展示来源跨站，未知站点直接显示主机名。
export function sourceSiteName(href) {
  const host = URL.parse(href)?.hostname.replace(/^www\./, '');
  return SITE_NAMES[host] ?? (host || href);
}

export function artistProfiles(accounts) {
  return accounts.flatMap(account => {
    if (account.health?.state === 'disabled' || account.platform === 'Y') return [];
    const pixiv = account.platform === 'P';
    const profile = pixiv ? candidateProfile(account) : account.homepageUrl;
    if (!profile) return [];
    return [{
      name: account.displayName || account.accountUid,
      href: pixiv ? profile + '/artworks' : profile,
      title: pixiv ? 'Pixiv 作品页' : account.platform + ' 画师页',
    }];
  });
}

// 三个动作本体（各自唯一实现）：新标签打开；href 为 null 不动作。
export function openTagPage(card, tag) {
  const href = tagHref(card, tag);
  if (href) window.open(href, '_blank', 'noopener');
}

export function openPostPage(card) {
  const href = postPageHref(card);
  if (href) window.open(href, '_blank', 'noopener');
}

export function openSourceWork(card) {
  const href = sourceWorkHref(card);
  if (href) window.open(href, '_blank', 'noopener');
}
