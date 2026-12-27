import { galleryTagTypes, toPostedAtMs } from './yandere.js';
import { postFamily } from './booru-work-id.js';
import { artistUrl, firstPartyLink } from '../firstparty.js';

function profileLink(source) {
  const url = URL.parse(source);
  if (!url) return null;
  const link = firstPartyLink(url);
  if (link?.source === 'TWITTER') return artistUrl(link.source, url.pathname.split('/')[1].toLowerCase());
  if (link?.workId?.includes('~')) return artistUrl(link.source, link.workId.split('~')[0]);
  return url.href;
}

export function createGalleryBooruClient(origin, gallery) {
  async function fetchPosts({ tags, egress, fullCatalog = false }) {
    const result = await gallery(tags, egress, !fullCatalog);
    if (!result.ok) return { ...result, works: [] };
    const works = result.body.map(post => ({
      sourcePid: String(post.id), artistTag: post.tags_artist?.trim() ?? '',
      ...postFamily(post),
      tags: post.tags?.split(/\s+/).filter(Boolean) ?? [], tagTypes: galleryTagTypes(post),
      contentKey: post.md5, originUrl: post.source, fileUrl: post.file_url,
      fileExt: post.file_ext ?? post.extension ?? null,
      previewUrl: post.preview_url, sampleUrl: post.sample_url, galleryName: post.galleryName,
      width: post.width, height: post.height, fileSize: post.file_size,
      postedAt: toPostedAtMs(post.date, 'date'),
    }));
    return { ok: true, outcome: 'ok', works };
  }

  async function fetchArtist(name, { egress, profile = false } = {}) {
    const result = await fetchPosts({ tags: name, egress });
    if (!result.ok) return result;
    const own = !/\s/.test(name) ? result.works.filter(item => item.artistTag === name) : [];
    const work = own[0] ?? (!profile && result.works.find(item => item.tagTypes[name] === 'artist'));
    const urls = [...new Set(own.flatMap(item => [item.originUrl, profileLink(item.originUrl)]).filter(Boolean))];
    const artist = work ? { id: name, name, urls } : null;
    return { ok: true, artist };
  }

  async function fetchPostTags({ id, egress }) {
    const result = await fetchPosts({ tags: `id:${id}`, egress });
    const work = result.works.find(item => item.sourcePid === String(id));
    return { ok: Boolean(work), outcome: result.outcome, work, orderedTags: work?.tags, tags: work?.tagTypes ?? {} };
  }
  return { origin, fetchPosts, fetchArtist, fetchPostTags };
}
