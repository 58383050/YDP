// B05 M5 前端相似事实读客户端：两个轮次 GET 的唯一 HTTP 出口（会话只认这里的函数签名）。
// 人工 DPY 提交不在此文件（归 dpy-api.js，按业务边界各持一个出口）。

export async function fetchSimilarityRound(artistId, roundId = null) {
  const res = await fetch(`/api/waterfall/similarity/round?artistId=${encodeURIComponent(String(artistId))}${roundId != null ? `&roundId=${encodeURIComponent(String(roundId))}` : ''}`);
  if (!res.ok) throw Object.assign(new Error('http_error'), { status: res.status });
  return res.json();
}

export async function fetchCompletedRoundsSince(artistId, afterCompletedSeq = null, limit = 20) {
  const after = afterCompletedSeq != null ? `&afterCompletedSeq=${encodeURIComponent(String(afterCompletedSeq))}` : '';
  const res = await fetch(`/api/waterfall/similarity/rounds?artistId=${encodeURIComponent(String(artistId))}${after}&limit=${encodeURIComponent(String(limit))}`);
  if (!res.ok) throw Object.assign(new Error('http_error'), { status: res.status });
  return res.json();
}
