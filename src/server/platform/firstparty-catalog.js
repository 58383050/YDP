import { artistUrl, firstPartyLink, firstPartyWork } from './firstparty.js';
import { isImageFileName } from '../image/file-name.js';

function credit(source, row) {
  switch (source) {
    case 'TWITTER': return [row.author?.name, row.tweet_id, row.author?.nick];
    case 'BLUESKY': return [row.author?.handle, row.post_id, row.author?.displayName];
    case 'SKEB': return [row.creator?.screen_name, row.post_num, row.creator?.name];
    case 'MISSKEY': return [row.user?.username, row.id, row.user?.name];
    case 'PAWOO': return [row.account?.username, row.id, row.account?.display_name];
    case 'ARTSTATION': return [row.user?.username ?? row.userinfo?.username, row.hash_id, row.user?.full_name];
    case 'DEVIANTART': return [row.author?.username ?? row.username, row.index];
    case 'TUMBLR': return [row.blog_name, row.id, row.blog?.title];
    case 'NEWGROUNDS': return [row.user, row.slug];
    case 'BILIBILI': return [row.user_id, row.id, row.username];
    case 'WEIBO': return [row.status?.user?.idstr ?? row.status?.user?.id,
      row.status?.mblogid ?? row.status?.id, row.status?.user?.screen_name];
    case 'LOFTER': {
      const blog = row.blogInfo;
      const key = `${BigInt(blog.blogId ?? row.blogId).toString(16)}_${BigInt(row.id).toString(16)}`;
      return [row.blog_name, key, blog.blogNickName];
    }
  }
}

function imageExtension(source, row) {
  if (source === 'MISSKEY' && row.reply?.files?.some(file => file.url === row.file_url)) return null;
  if (source === 'NEWGROUNDS' && row.comment_html && row.num > 0 && row.image !== row.file_url) return null;
  if (source === 'LOFTER' && row.type === 4) return null;
  const url = URL.parse(row.file_url);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
  if (row.is_preview || row.is_original === false || row.original?.is_movie || row.asset?.has_embedded_player ||
      row.content_category === 'thumb' || ['video', 'gifv', 'audio'].includes(row.media?.type) ||
      row.type === 'video' || row.file?.type?.startsWith('video/') || row.source === 'video' ||
      (row.extension && !isImageFileName(`file.${row.extension}`)) ||
      [row.preview_url, row.sample_url, row.preview_file_url, row.thumbnail_url, row.thumbnail,
        row.file?.thumbnailUrl, row.media?.preview_url].includes(row.file_url)) return null;
  if (/(?:^|\/)(?:thumb(?:nail)?s?|previews?|samples?|small|video_thumb)(?:[./_-]|$)/i.test(url.pathname)) return null;
  if (url.hostname === 'pbs.twimg.com' && url.searchParams.has('name') && url.searchParams.get('name') !== 'orig') return null;
  const suffix = url.pathname === '/xrpc/com.atproto.sync.getBlob' ? null : /\.([a-z\d]+)$/i.exec(url.pathname)?.[1];
  const ext = suffix ?? url.searchParams.get('format') ?? row.extension ?? row.file?.type?.split('/')[1];
  return /^[a-z\d]+$/i.test(ext) && isImageFileName(`file.${ext}`) ? ext.toLowerCase() : null;
}

function requestFor(source, target) {
  if (!target.startsWith('id:')) {
    const uid = target.toLowerCase();
    const url = artistUrl(source, uid, true);
    return url && { url, uid };
  }
  const [key, page, ...rest] = target.slice(3).split('!');
  if (rest.length || (page !== undefined && !/^\d+$/.test(page))) return null;
  const parts = key.split('~');
  const work = firstPartyWork(source, parts.length === 2 ? parts[0] : '', parts.at(-1));
  if (!work || work.workId !== key || firstPartyLink(new URL(work.url))?.workId !== key) return null;
  return { url: work.url, key, page };
}

export function firstPartyCatalog(source, target, extract, proxy, galleryAccounts, egress) {
  const request = requestFor(source, target);
  if (!request) throw new Error('invalid_gallery_target');
  const query = { platform: source, url: request.url, proxy };
  const attempt = auth => readWorks(source, request, extract(auth ? { ...query, auth } : query, egress));
  return galleryAccounts ? galleryAccounts.run(source, proxy, attempt, egress?.accountUid, egress) : attempt();
}

async function readWorks(source, request, rows) {
  const works = new Map();
  const counts = new Map();
  for await (const row of rows) {
    const extension = imageExtension(source, row);
    if (!extension || row.instance_remote || row.retweet_id || row.reblog || row.renote || row.reblogged_from_id) continue;
    const [author, id, name] = credit(source, row);
    const accountUid = String(author ?? '').toLowerCase();
    if (!accountUid || !id || !artistUrl(source, accountUid)) throw new Error('missing_gallery_credit');
    if (request.uid && request.uid !== accountUid && request.uid !== row.author?.did) continue;
    const work = firstPartyWork(source, accountUid, id);
    if (!work) throw new Error('invalid_gallery_work');
    const aliases = source === 'WEIBO' ? [String(row.status.id)] : [];
    if (source === 'BLUESKY' && row.author.did) aliases.push(`${row.author.did}~${id}`);
    if (request.key && work.workId !== request.key && !aliases.includes(request.key)) throw new Error('wrong_gallery_work');
    const position = row.num ?? (counts.get(work.workId) ?? 0) + 1;
    if (row.num == null) counts.set(work.workId, position);
    if (!/^\d+$/.test(position)) throw new Error('invalid_gallery_position');
    if (request.page !== undefined && String(position) !== request.page) continue;
    const sourcePid = `${work.workId}!${position}`;
    const prior = works.get(sourcePid);
    if (prior && prior.fileUrl !== row.file_url) throw new Error('conflicting_gallery_image');
    const size = row.file?.properties ?? row.media?.meta?.original ?? row.asset ?? row.original ?? row.target ?? row.photo ?? row;
    const date = Date.parse(row.date ?? row.status?.date);
    const tags = row.tags ?? row.hashtags;
    works.set(sourcePid, {sourcePid, accountUid, artistName: String(name ?? '').trim() || accountUid,
      ...(/^[1-9]\d*$/.test(row.count) && { imageCount: Number(row.count) }),
      originUrl: work.url, fileUrl: row.file_url, extension, width: size.width, height: size.height,
      galleryName: row.galleryName,
      postedAt: Number.isFinite(date) ? date : null,
      tags: Array.isArray(tags) ? tags.map(tag => tag?.name ?? tag).filter(tag => typeof tag === 'string') : undefined});
  }
  if (request.page === undefined) {
    for (const item of works.values()) {
      if (item.imageCount == null) {
        const key = item.sourcePid.split('!')[0];
        const total = counts.get(key);
        if (total != null && total > 0) item.imageCount = total;
      }
    }
  }
  return {ok:true, outcome:'ok', works:[...works.values()]};
}
