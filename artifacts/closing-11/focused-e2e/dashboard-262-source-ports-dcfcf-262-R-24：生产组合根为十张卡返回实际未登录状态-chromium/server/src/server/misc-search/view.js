// B09 seq 525（G-CAND-546）：把逐图结论整理成结果页可直接用的四区事实，
// 并给出「查看画师」所需判定：registered / unregistered / disputed。
// 分组算法只在 group-results.js；本文件只做「结果页视图」这一件事——移走它，四区与查看判定一起失效。
// 定位只认稳定身份（来源平台 + 画师稳定 ID）经 identity 域既有读面回答是否已登记；
// 不按重名、父目录名或转载 tag 定位，也不在此写任何身份事实（查看画师不建档）。
import { groupByArtist } from './group-results.js';
import { SOURCE_PLATFORM } from './sources.js';

function platformOf(sourceId) {
  return SOURCE_PLATFORM[sourceId] ?? null;
}

export function createResultView({ identityRepo }) {
  function artistViewOf({ artist, sourceIds }) {
    const platform = sourceIds.map(platformOf).find((value) => value !== null) ?? null;
    if (platform === null) {
      // 该来源没有可绑定的平台稳定身份（如 IQDB/SauceNAO 的算法命中）：
      // 只能算「可信但未入库」，不得冒充已登记，也不得凭空造 UID。
      return { state: 'unregistered', platform: null, accountUid: null, artist: { ...artist } };
    }
    const conflicts = identityRepo.listConflictRows({ platform, accountUid: artist.id });
    if (conflicts.length > 0) {
      return {
        state: 'disputed',
        platform,
        accountUid: artist.id,
        candidates: conflicts.flatMap((group) => group.members.map((member) => member.artist_id)),
      };
    }
    const accounts = identityRepo.listAccountsByPlatformUid(platform, artist.id);
    if (accounts.length === 0) {
      return { state: 'unregistered', platform, accountUid: artist.id, artist: { ...artist } };
    }
    const artistId = accounts[0].artist_id;
    return {
      state: 'registered',
      artistId,
      name: identityRepo.currentName(artistId) ?? artist.name,
      // 平台限定身份同时交出：前端只拿它做既有侧栏的可见定位，不按重名找人。
      platform,
      accountUid: artist.id,
    };
  }

  function viewOf(records) {
    const grouped = groupByArtist(records);
    return {
      groups: grouped.groups.map((group) => ({
        key: group.key,
        artist: group.artist,
        images: group.images,
        viewArtist: artistViewOf({
          artist: group.artist,
          sourceIds: [...new Set(group.images.map((image) => image.verifiedSourceId))],
        }),
      })),
      pending: grouped.pending,
      unknown: grouped.unknown,
      conflict: grouped.conflict,
      failed: grouped.failed,
    };
  }

  return { viewOf };
}
