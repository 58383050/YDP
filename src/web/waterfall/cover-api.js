// B06 M3（740/743/746/748/750）：普通封面读取、视口排程与按画师清理的同源 /api/cover 封装。
import { publishCoverEvent } from '../shell/cover-events.js';

// @state-holder 只借用卡片持有的 URL，随卡片更换和销毁解除关联。
const visibleCovers = new WeakMap();

export function bindCover(card, url) {
  if (url) visibleCovers.set(card, url);
  else visibleCovers.delete(card);
}

export function coverUrlOf(card) {
  return visibleCovers.get(card);
}

export async function fetchCoverBlob(card, { sample = true } = {}) {
  const params = new URLSearchParams();
  if (card?.pageKey) params.set('pageKey', card.pageKey);
  if (!sample) params.set('variant', 'thumb');
  const path = card?.localOriginal ? `/api/preview/hd/${card.workId}` : `/api/cover/${card.workId}`;
  if (card?.localOriginal) params.set('local', '1');
  const qs = params.toString();
  try {
    const res = await fetch(`${path}${qs === '' ? '' : `?${qs}`}`);
    if (!res.ok) return null;
    const blob = await res.blob();
    return blob.size > 0 ? blob : null;
  } catch {
    return null;
  }
}

function scheduleCovers(groups) {
  return fetch('/api/cover/schedule', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(groups),
  }).catch(() => {});
}

// 单实例封面排程协调：仅在视图初次打开时附带 viewId 展开全视图未加载页；普通滚动仅排程当前可见与即将可见（F01）。
export function createCoverScheduler({ viewIdOf, send = scheduleCovers }) {
  let scheduledViewId = null;
  return {
    onViewport(groups) {
      const viewId = viewIdOf();
      if (viewId && scheduledViewId !== viewId) {
        scheduledViewId = viewId;
        return send({ ...groups, viewId });
      }
      return send({
        visible: groups.visible,
        imminent: groups.imminent,
        rest: [],
        ...(groups.variant ? { variant: groups.variant } : {}),
      });
    },
  };
}

export async function purgeArtistCover(artistId) {
  try {
    const res = await fetch('/api/cover/purge-artist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artistId }),
    });
    if (!res.ok) return false;
    publishCoverEvent({ kind: 'artist-purged', artistId });
    return true;
  } catch {
    // 清理失败不影响当前浏览，占位卡保持原状；结果如实交给调用方（B12-920 提示条）。
    return false;
  }
}
