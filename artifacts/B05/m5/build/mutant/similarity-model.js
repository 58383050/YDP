// B05 M5 前端纯函数（方案 §2.6）：相似轮 URL、游标读写与画师范围判定的唯一实现。

export function similarityRoundUrl(artistId, roundId = null) {
  const params = new URLSearchParams({ artistId: String(artistId) });
  if (roundId != null) params.set('roundId', String(roundId));
  return `/api/waterfall/similarity/round?${params.toString()}`;
}

export function similarityRoundsUrl(artistId, afterCompletedSeq = null, limit = 20) {
  const params = new URLSearchParams({ artistId: String(artistId) });
  if (afterCompletedSeq != null) params.set('afterCompletedSeq', String(afterCompletedSeq));
  params.set('limit', String(limit));
  return `/api/waterfall/similarity/rounds?${params.toString()}`;
}

export function similarityCursorKey(artistId) {
  return `similarity_cursor_${artistId}`;
}

export function readSimilarityCursor(storage, artistId) {
  const raw = storage.getItem(similarityCursorKey(artistId));
  if (raw == null) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function writeSimilarityCursor(storage, artistId, completedSeq) {
  const current = readSimilarityCursor(storage, artistId);
  if (current != null && completedSeq <= current) return; // 只增不减
  storage.setItem(similarityCursorKey(artistId), String(completedSeq));
}

export function isInScope(artistId, currentSelected) {
  return Array.isArray(currentSelected) && currentSelected.includes(artistId);
}

// 当前勾选集合的唯一派生处（R2-B06）：读取面面板记录（服务端 selected 事实的前端副本），
// 不另存第二份勾选状态；会话范围、勾选变化判定都只经此函数。
export function selectedArtistIdsOf(panel) {
  return (panel?.artists ?? []).filter((row) => row.selected === true).map((row) => row.artistId).sort((a, b) => a - b);
}
