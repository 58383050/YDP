import { decodeProbe } from '../image/format.js';
import { cacheImageComputation } from '../image/content-cache.js';

const MAX_VALIDATED_REVISIONS = 16384;

export function keyOf(workId, pageKey = null, variant = 'sample') {
  return `${workId}#${pageKey == null || pageKey === '' ? '' : String(pageKey)}#${variant}`;
}

export function normPageKey(pageKey) {
  return pageKey == null || pageKey === '' ? null : String(pageKey);
}

// PF-056：缓存可用性唯一判定。只读到文件头/元数据不够——IDAT 坏而 IHDR 正常时
// metadata() 仍成功，必须做整像素解码才能识别；损坏即返回 null 走单次重建。
export function createCoverReader(cache) {
  const validate = cacheImageComputation(bytes => decodeProbe(bytes, { full: true }));
  const validated = new Map();
  async function readUsableCache(workId, pageKey, variant) {
    const cached = await cache.read(workId, pageKey, variant);
    if (!cached) return null;
    const id = keyOf(workId, pageKey, variant);
    const known = validated.get(id);
    if (cached.revision != null && known?.revision === cached.revision) {
      validated.delete(id);
      validated.set(id, known);
      return cached;
    }
    try {
      await validate(cached.bytes);
      if (cached.revision != null) {
        validated.set(id, { revision: cached.revision, artistId: cached.artistId });
        if (validated.size > MAX_VALIDATED_REVISIONS) {
          validated.delete(validated.keys().next().value);
        }
      }
      return cached;
    } catch {
      validated.delete(id);
      return null;
    }
  }
  readUsableCache.invalidate = (id) => validated.delete(id);
  readUsableCache.invalidateArtist = (artistId) => {
    for (const [id, entry] of validated) {
      if (entry.artistId === artistId) validated.delete(id);
    }
  };
  return readUsableCache;
}
