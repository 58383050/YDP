import { createRequire } from 'node:module';
const native = createRequire(import.meta.url)('../native/kernel.node');
// 来源 URL 结构解析（R-10 / R-10 补充）：Y/D 的 source 回链、Pixiv 作品与图片、
// Pixiv 画师主页、Y/D 帖子别名、Yande 图片直链 MD5。
// 纯函数：只读输入字符串，不触网、不触库、不写状态；未识别一律 null（调用方保持未知，
// 不得据此判作品或画师不存在）。返回面只含生产读取的字段：Pixiv 回链给
// { source:'P', sourcePid, page, lead }；Y/D 站点别名与 Yande 图片直链只用于识别
// 「非 Pixiv 来源」（source/lead），站点 ID 与 MD5 的解析留在内部、不进返回面（F-04）。
// lead=true 表示只是待核线索（短链未取最终 URL、裸文件名无 host、MD5 未反查），不作归同证据。
// 判定以 host 为准：路径里出现 Pixiv 域名不构成身份（假域名负例）。
// 短链（/i/、/u/、pixiv.me）按可信跳转后的最终 URL 解析；本文件只处理路径/文件名形态。

import { galleryBooruSite } from '../../shared/gallery-booru.js';
import { firstPartyLink } from './firstparty.js';

const LANG_SEG = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;
const DIGITS = /^\d+$/;
const IMAGE_EXT = /\.(?:jpe?g|png|gif|webp|zip)$/i;
const SIZE_SUFFIX = '(?:_(?:master1200|square1200|custom1200))?';
const MD5_HEX = /^[0-9a-f]{32}$/i;

function isPixivPageHost(host) {
  return host === 'pixiv.net' || host.endsWith('.pixiv.net');
}

// 可信 Pixiv host：主页/作品/图片页，以及短链跳转后的 pixiv.me 页。
export function isPixivHost(host) {
  return isPixivPageHost(host) || host === 'pixiv.me';
}

function isPixivImageHost(host) {
  return (
    host === 'pximg.net' ||
    host.endsWith('.pximg.net') ||
    /^(?:i|img)\d*\.pixiv\.net$/.test(host)
  );
}

function isYandeHost(host) {
  return host === 'yande.re' || host.endsWith('.yande.re');
}

function isDanbooruHost(host) {
  return host === 'danbooru.donmai.us';
}

// 列表页只提供待查的单个标签，画师身份仍须由站点画师记录确认。
export function artistTagLinkOf(url, instance) {
  const path = url.pathname.replace(/\/$/, '');
  let source;
  const native = galleryBooruSite(url);
  if (native && url.searchParams.get('s') === 'list') source = native;
  else if (instance && path === '/post') source = instance;
  else if (isYandeHost(url.hostname) && path === '/post') source = 'Y';
  else if (isDanbooruHost(url.hostname) && path === '/posts') source = 'D';
  else return null;
  const tags = url.searchParams.getAll('tags');
  const name = tags[0]?.trim();
  return { source, name: tags.length === 1 && name && !/\s/.test(name) ? name : null };
}

// 带 scheme / 协议相对 / 无 scheme 的 host+path 都归一成 URL；裸文件名与相对路径返回 null，
// 由调用方按「无 host 可判」的图片文件名形态处理。
function asUrl(input) {
  if (typeof input !== 'string') return null;
  const raw = input.trim();
  if (raw === '') return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    try {
      return new URL(raw);
    } catch {
      return null;
    }
  }
  if (raw.startsWith('//')) {
    try {
      return new URL(`https:${raw}`);
    } catch {
      return null;
    }
  }
  if (raw.includes('/')) {
    const first = raw.split(/[/?#]/, 1)[0];
    if (first.includes('.')) {
      try {
        return new URL(`https://${raw}`);
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function segmentsOf(u) {
  return native.segments(u.pathname);
}

export function isLanguageSegment(segment) {
  return LANG_SEG.test(segment);
}

function lastSegmentOf(u) {
  const raw = u.pathname.split('/').filter(Boolean).pop();
  if (raw === undefined) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function bareName(input) {
  if (typeof input !== 'string') return null;
  const raw = input.trim().split(/[?#]/, 1)[0];
  const parts = raw.split(/[\\/]/).filter(Boolean);
  return parts.pop() ?? null;
}

// 作品页（含语言段）与旧式 member_illust.php?illust_id=：只给 PID，页号待定。
// /i/<PID> 是短链，只给待核线索（lead）——须经允许出网的入口取得最终 URL 后才能作证据。
function artworkFromUrl(u) {
  if (!isPixivPageHost(u.hostname)) return null;
  if (u.pathname.toLowerCase() === '/member_illust.php') {
    const id = u.searchParams.get('illust_id');
    return DIGITS.test(id ?? '') ? { pid: id } : null;
  }
  const segments = segmentsOf(u);
  const lower = segments.map((segment) => segment.toLowerCase());
  if (lower.length === 2 && lower[0] === 'i' && DIGITS.test(segments[1])) {
    return { pid: segments[1], lead: true };
  }
  const at = lower.indexOf('artworks');
  if (at === 0 || (at === 1 && LANG_SEG.test(segments[0]))) {
    const pid = segments[at + 1];
    if (DIGITS.test(pid ?? '')) return { pid };
  }
  return null;
}

// 历史/现代图片文件名：<pid>_pN、<pid>-<hash>_pN、<pid>_big_pN 给页号；
// 无页号形态（<pid>.<ext>、_m/_s/_64x64/_master1200）页号待定；ugoira 静态页号待定。
// 缩略图与原图之分归下载选源，不在身份返回面重复表示（F-04）。
function imageNameFacts(name) {
  if (!IMAGE_EXT.test(name)) return null;
  const hashed = new RegExp(`^(\\d+)-[0-9a-z]+_p(\\d+)${SIZE_SUFFIX}\\.[a-z0-9]+$`, 'i').exec(name);
  if (hashed) return { pid: hashed[1], page: `p${hashed[2]}` };
  const big = new RegExp(`^(\\d+)_big_p(\\d+)${SIZE_SUFFIX}\\.[a-z0-9]+$`, 'i').exec(name);
  if (big) return { pid: big[1], page: `p${big[2]}` };
  const page = new RegExp(`^(\\d+)_p(\\d+)${SIZE_SUFFIX}\\.[a-z0-9]+$`, 'i').exec(name);
  if (page) return { pid: page[1], page: `p${page[2]}` };
  const ugoira = /^(\d+)_ugoira[0-9x]*\.[a-z0-9]+$/i.exec(name);
  if (ugoira) return { pid: ugoira[1], page: null };
  const sized = /^(\d+)_\d+x\d+\.[a-z0-9]+$/i.exec(name);
  if (sized) return { pid: sized[1], page: null };
  const plain = /^(\d+)(?:_(?:m|s|master1200|square1200|custom1200))?\.[a-z0-9]+$/i.exec(name);
  if (plain) return { pid: plain[1], page: null };
  return null;
}

// 旧图片域名（i*/img* 数字变体）与 CDN：路径须落在图片目录（img-original/img-master/img-thumb/img/c）。
function imageFromUrl(u) {
  if (!isPixivImageHost(u.hostname)) return null;
  const segments = segmentsOf(u).map((segment) => segment.toLowerCase());
  const imagePath = segments.some(
    (segment) => segment === 'img-original' || segment === 'img-master' || segment === 'img-thumb' || segment === 'img',
  );
  if (!imagePath) return null;
  const name = lastSegmentOf(u);
  return name === null ? null : imageNameFacts(name);
}

// Y/D 帖子别名：Y /post/view/<id>、/post/show?id=<id>、/post/show/<id>/<尾段>；
// D /post/show/<id>[/<标题>]、官方 /posts/<id>。safebooru 同 DID 未验证，不解析（待核）。
// 数字 ID 的提取只用于识别该形态（Y/D 回链不是 Pixiv 归同证据，工程内也无按 yid/did 取数的入口）。
function booruPostFromUrl(u, instance) {
  const site = galleryBooruSite(u);
  if (site && u.searchParams.get('s') === 'view') {
    const ids = u.searchParams.getAll('id');
    return ids.length === 1 && /^[1-9]\d*$/.test(ids[0]) ? { site, postId: ids[0] } : null;
  }
  const segments = segmentsOf(u);
  const lower = segments.map((segment) => segment.toLowerCase());
  if (instance || isYandeHost(u.hostname)) {
    if (lower[0] === 'post' && lower[1] === 'view' && DIGITS.test(segments[2] ?? '')) {
      return { site: instance ?? 'Y', postId: segments[2] };
    }
    if (lower[0] === 'post' && lower[1] === 'show') {
      const id = u.searchParams.get('id');
      if (DIGITS.test(id ?? '')) return { site: instance ?? 'Y', postId: id };
      if (DIGITS.test(segments[2] ?? '')) return { site: instance ?? 'Y', postId: segments[2] };
    }
    return null;
  }
  if (isDanbooruHost(u.hostname)) {
    if (lower[0] === 'posts' && DIGITS.test(segments[1] ?? '')) {
      return { site: 'D', postId: segments[1] };
    }
    if (lower[0] === 'post' && lower[1] === 'show' && DIGITS.test(segments[2] ?? '')) {
      return { site: 'D', postId: segments[2] };
    }
  }
  return null;
}

// 仅交给对应站点核实，图片文件名里的数字不作作品号。
export function catalogLead(url, instance) {
  const md5 = yandeMd5FromUrl(url);
  if (md5) return { source: 'Y', md5 };
  const y = (instance || isYandeHost(url.hostname)) && /^\/artist\/show\/([1-9]\d*)\/?$/.exec(url.pathname);
  if (y) return { source: instance || 'Y', artistId: y[1] };
  const d = isDanbooruHost(url.hostname) && /^\/artists\/([1-9]\d*)\/?$/.exec(url.pathname);
  return d ? { source: 'D', artistId: d[1] } : null;
}

function yandeMd5FromUrl(u) {
  if (!isYandeHost(u.hostname)) return null;
  const segments = segmentsOf(u);
  const lower = segments.map((segment) => segment.toLowerCase());
  if (lower[0] === 'post' && lower[1] === 'show') {
    const md5 = u.searchParams.get('md5');
    return MD5_HEX.test(md5 ?? '') ? md5.toLowerCase() : null;
  }
  if (lower[0] === 'image' || lower[0] === 'jpeg' || lower[0] === 'sample') {
    return MD5_HEX.test(segments[1] ?? '') ? segments[1].toLowerCase() : null;
  }
  return null;
}

// 来源 URL → 归同身份：Pixiv 作品/图片给 PID（CDN 的 _pN 另给页号）；Y/D 帖子别名与
// Yande 图片直链只给 source/lead（识别为非 Pixiv 来源，不作归同证据）。未识别返回 null。
export function sourceWorkOf(input) {
  const u = asUrl(input);
  if (u !== null) {
    const link = firstPartyLink(u);
    if (link?.workId) {
      return {
        source: link.source,
        sourcePid: link.workId,
        page: link.photo != null ? `p${link.photo - 1}` : null,
        ...(link.photo != null && { photo: link.photo }),
        lead: false,
      };
    }
    const artwork = artworkFromUrl(u);
    if (artwork) return { source: 'P', sourcePid: artwork.pid, page: null, lead: artwork.lead === true };
    const image = imageFromUrl(u);
    if (image) return { source: 'P', sourcePid: image.pid, page: image.page, lead: false };
    const post = booruPostFromUrl(u);
    if (post) return { source: post.site, lead: false };
    const md5 = yandeMd5FromUrl(u);
    if (md5) return { source: 'Y', lead: true };
    return null;
  }
  const name = bareName(input);
  const facts = name === null ? null : imageNameFacts(name);
  return facts ? { source: 'P', sourcePid: facts.pid, page: facts.page, lead: true } : null;
}

// 作品链接 → 来源作品号（seq 835 添加入口用）。与 sourceWorkOf 共用同一内部解析，不另写路径规则；
// 本面只回答「该链接指向哪个来源的哪件作品」，不作归同证据：待核形态（短链 /i/、Yande MD5 直链）
// 不返回，由调用方按未识别处理（不得据此判作品或画师不存在）。
export function workLinkOf(input, instance) {
  const u = asUrl(input);
  if (u === null) return null;
  const link = firstPartyLink(u);
  if (link?.workId) return { source: link.source, workId: link.workId };
  const artwork = artworkFromUrl(u);
  if (artwork && artwork.lead !== true) return { source: 'P', workId: artwork.pid };
  const image = imageFromUrl(u);
  if (image) return { source: 'P', workId: image.pid };
  const post = booruPostFromUrl(u, instance);
  if (post) return { source: post.site, workId: post.postId };
  return null;
}

// A short link supplies a PID to check, and the normalized URL to request.
export function pixivShortLinkOf(input) {
  const url = asUrl(input);
  if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password) return null;
  const artwork = artworkFromUrl(url);
  return artwork?.lead ? { url: url.href, workId: artwork.pid } : null;
}

// 调用方先核验响应状态。作品短链只能由同一 PID 的 Pixiv 作品或图片终点确认。
export function confirmedPixivWork(lead, finalUrl) {
  const work = workLinkOf(finalUrl);
  return work?.source === 'P' && work.workId === lead.workId ? work : null;
}

