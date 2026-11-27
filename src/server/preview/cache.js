// B05 M4 预览缓存唯一实现（方案 §2 持有者行／§5.2；seq 693/694/703/704/705/706 ＋ B05-R1）：
// 进程内 LRU＋24h TTL＋在途共享。有限容量自动淘汰（条目数与总字节双限，先到为准逐出最久
// 未用）；TTL 自成功写入起算、命中只刷新 LRU 次序不续期；失败不入缓存（下次重试）；
// 无取消路径——客户端断开不影响在途完成与入缓存（706）；不落表、不写盘、无清理入口（703）。
// 唯一消费者＝preview/routes.js；预取＝同一 get 的普通取图（不设独立队列、不累计）。

export function createPreviewCache({
  fetchPreview,
  now = Date.now,
  maxEntries = 16,
  maxBytes = Infinity,
  maxBytesOf = null,
  ttlMs = 24 * 3600 * 1000,
}) {
  const entries = new Map(); // key -> { result, bytes, expiresAt }；插入序＝LRU 序（最前＝最久未用）
  const inflight = new Map(); // key -> Promise（同一 (workId,pageKey) 同时只发一次上游）
  let totalBytes = 0;

  function limitBytes() {
    return maxBytesOf ? maxBytesOf() : maxBytes;
  }

  function evict() {
    const cap = limitBytes();
    while (entries.size > maxEntries || totalBytes > cap) {
      const oldest = entries.keys().next().value;
      const entry = entries.get(oldest);
      entries.delete(oldest);
      totalBytes -= entry.bytes;
    }
  }

  function get({ workId, pageKey = null }) {
    const key = `${workId}#${pageKey ?? ''}`;
    const hit = entries.get(key);
    if (hit) {
      if (hit.expiresAt <= now()) {
        entries.delete(key); // 过期视为未命中并删除（B05-R1）
        totalBytes -= hit.bytes;
      } else {
        entries.delete(key);
        entries.set(key, hit); // 只刷新 LRU 次序；expiresAt 不续期
        evict(); // seq 69：容量缩小时安全淘汰，不强制关闭已打开结果
        return Promise.resolve(hit.result);
      }
    }
    const pending = inflight.get(key);
    if (pending) return pending; // 在途共享：并发两次只有一次上游（705）
    const job = fetchPreview({ workId, pageKey })
      .then((result) => {
        if (result.ok) {
          entries.set(key, { result, bytes: result.body.byteLength, expiresAt: now() + ttlMs });
          totalBytes += result.body.byteLength;
          evict();
        }
        return result; // 失败不入缓存（下次重试）
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, job);
    return job;
  }

  // 预取＝以同一 get 登记的普通取图（重复预取命中在途/已缓存即返回）；调用方不等待结果。
  function prefetch({ workId, pageKey = null }) {
    get({ workId, pageKey }).catch(() => {
      /* 预取失败不产生用户可见状态；结果本身已由 get 如实返回给真实消费者 */
    });
  }

  return { get, prefetch };
}
