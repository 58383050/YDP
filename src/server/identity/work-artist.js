// R-08 反查入口：本地图片名解析出的作品号 → 站点当前画师资料。
// 只按作品号查正确端点，不按旧名搜索；网络失败如实返回 temporary，调用方保留原状态。
// 依赖只经 clientFor(source) 注入适配器公开面，本文件不 import platform/adapters/*。
import { observationKey } from './artist-observation.js';
import { firstPartyOrigin } from '../platform/firstparty.js';

function failed() {
  return { ok: false, reason: 'temporary' };
}

// Y 的画师名只由 include_tags 标签类型表给出（冻结原件 getPostDetail 同形：api_version=2&include_tags=1）。
// 同一条作品出现两个及以上 artist 条目＝无法唯一确定，不得取首条。
export function artistNamesFromTagMap(tags) {
  if (!tags || typeof tags !== 'object' || Array.isArray(tags)) return [];
  return Object.entries(tags).filter(([, kind]) => kind === 'artist').map(([name]) => name);
}

// D 的 tag_string_artist 按首次出现顺序保留原始拼写，重复署名不增加作者数。
export function danbooruArtistNames(artistTag) {
  return [...new Set(String(artistTag ?? '').match(/\S+/g))];
}

export function danbooruCredits(work) {
  if (work.tags && work.tagTypes) return { tags: work.tags, types: work.tagTypes };
  const tags = danbooruArtistNames(work.artistTag);
  return { tags, types: Object.fromEntries(tags.map(tag => [tag, 'artist'])) };
}

export async function readCredits(client, source, id, egress) {
  if (!client) return;
  const options = { verifyId: true, egress };
  const result = source === 'D' ? await client.fetchPost(id, options) : await client.fetchPostTags({ id, ...options });
  if (!result.ok) return result;
  const facts = source === 'D' ? danbooruCredits(result.work) : { tags: result.orderedTags, types: result.tags };
  return { ok: true, ...facts, origin: result.work.originUrl };
}

export async function resolveWorkArtist({ source, workId, clientFor, egress, observations }) {
  const client = clientFor?.(source);
  if (!client) return failed();
  const options = egress ? { egress } : {};
  if (firstPartyOrigin(source)) {
    const response = await client.fetchPosts({ tags: `id:${workId}`, ...options });
    const work = response.ok && response.works[0];
    return work ? { ok: true, name: work.artistName, accountUid: work.accountUid } : failed();
  }
  let result;
  if (source === 'P') {
    result = await client.fetchIllust(workId, options);
    if (!result?.ok) return failed();
    const uid = String(result.illust?.sourceWorkId ?? '');
    // R-07：P 的名字只能由 /ajax/user/<uid>?full=1 的严格判定提供；
    // 反查结果本身（illust.artistName）不得作为改名依据，缺 fetchUser 即不可判。
    // 名字只随严格观测返回一次（观测即缓存条目），结果顶层不再重复。
    if (!uid || typeof client.fetchUser !== 'function') {
      return {
        ok: true,
        accountUid: uid,
        strictObservation: { verdict: 'uncertain', reason: 'strict_check_unavailable' },
      };
    }
    // F-01：观测按（来源, UID, 实际出口）去重；同一 UID 在别的口上的结论不得顶替本口。
    // 与存在性探针共用同一张表与同一键，同一口上同一 UID 一轮只问一次。
    const cacheKey = observationKey(source, { uid }, options.egress?.port ?? null);
    const cached = observations?.get(cacheKey);
    if (cached) {
      return {
        ok: true,
        accountUid: uid,
        strictObservation: cached,
      };
    }
    const checked = await client.fetchUser(uid, options);
    const observation = checked?.ok
      ? { verdict: 'present', reason: 'user_id_match', name: String(checked.user?.name ?? '') }
      : {
          verdict: checked?.outcome === 'user_missing' ? 'absent' : 'uncertain',
          reason: checked?.outcome ?? 'identity_mismatch',
        };
    const resolved = {
      ok: true,
      accountUid: uid,
      strictObservation: observation,
    };
    // 一次作业内同一 (来源, UID, 口) 的判定只发一次；后续作品与存在性探针复用本次 observation。
    observations?.set(cacheKey, observation);
    return resolved;
  }
  if (source === 'D') {
    result = await client.fetchPost(workId, options);
    if (!result?.ok) return failed();
    // Danbooru 的 tag_string_artist 是空白分隔的标签表；两个及以上画师标签＝无法唯一确定，
    // 与 Y 的 artist 标签表同一条判定，不取首条。
    const names = danbooruArtistNames(result.work?.artistTag);
    if (names.length > 1) return { ok: false, reason: 'artist_uncertain' };
    if (names.length === 0) return failed();
    return { ok: true, name: names[0] };
  }
  const classified = await client.fetchPostTags({ id: workId, ...options });
  if (!classified?.ok) return failed();
  const names = artistNamesFromTagMap(classified.tags);
  if (names.length > 1) return { ok: false, reason: 'artist_uncertain' };
  if (names.length === 0) return failed();
  return { ok: true, name: names[0] };
}
