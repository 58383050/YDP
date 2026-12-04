// B09 seq 523（G-CAND-544）：单个来源结果的「是否已核实原创出处」判定。纯函数。
// 只有 original 类候选、且带非空原始发布链接与作者（稳定 ID＋名称）才算核实；
// 转载／相似／相同／无 source 不算；同一来源出现两个不同作者＝冲突，也不算核实。
// 未完成核对的查询（受限／超时／出错／未接入）即使带回候选也不构成核实。

function isVerificationGrade(candidate) {
  return (
    candidate?.kind === 'original' &&
    typeof candidate.originalUrl === 'string' &&
    candidate.originalUrl.trim() !== '' &&
    typeof candidate.artist?.id === 'string' &&
    candidate.artist.id !== '' &&
    typeof candidate.artist.name === 'string' &&
    candidate.artist.name !== ''
  );
}

function distinctArtistsOf(candidates) {
  const byId = new Map();
  for (const candidate of candidates) {
    if (!byId.has(candidate.artist.id)) byId.set(candidate.artist.id, { ...candidate.artist });
  }
  return [...byId.values()];
}

export function judgeSourceResult(result) {
  if (result?.status !== 'ok') return { verdict: 'none', verified: null };
  const gradeable = (result.candidates ?? []).filter(isVerificationGrade);
  const artists = distinctArtistsOf(gradeable);
  if (artists.length === 1) {
    const verified = gradeable.find((candidate) => candidate.artist.id === artists[0].id);
    return { verdict: 'verified', verified };
  }
  if (artists.length > 1) return { verdict: 'conflict', verified: null };
  return { verdict: 'none', verified: null };
}
