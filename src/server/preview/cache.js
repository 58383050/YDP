// B05 M4 预览缓存唯一实现（方案 §2 持有者行／§5.2；seq 693/694/703/704/705/706 ＋ B05-R1）：
// 进程内 LRU＋24h TTL＋在途共享。有限容量自动淘汰（条目数与总字节双限，先到为准逐出最久
// 未用）；TTL 自成功写入起算、命中只刷新 LRU 次序不续期；失败不入缓存（下次重试）；
// 无取消路径——客户端断开不影响在途完成与入缓存（706）；不写表、无清理入口（703）。
// 详情缓存额外带作用域/版本令牌（seq 104/1088）：令牌变化即安全失效，不拿旧版本冒充命中。
// seq 106/107/109：已校验完成条目可经 store 落盘，进程退出只清内存与未校验在途字节。

import { detailKeyOf } from './detail-key.js';
import { overflowKeys } from './cache-capacity.js';

export function createPreviewCache({
  fetchPreview,
  fetchPrefetch = fetchPreview,
  now = Date.now,
  maxEntries = 16,
  maxBytes = Infinity,
  maxBytesOf = null,
  ttlMs = 24 * 3600 * 1000,
  versionOf = null,
  store = null,
}) {
  const entries = new Map(); // key -> { result, bytes, expiresAt, version }；插入序＝LRU 序
  // 普通预取与当前详情分开在途：点开正在普通预取的当前页时，详情立即走独立取图。
  const inflight = { detail: new Map(), prefetch: new Map() };
  let generation = 0;

  function limitBytes() {
    return maxBytesOf ? maxBytesOf() : maxBytes;
  }

  function enforceStore() {
    store?.enforce?.({ maxEntries, maxBytes: limitBytes(), now: now() });
  }

  function evict() {
    const evicted = overflowKeys(
      [...entries].map(([key, entry], index) => ({ key, bytes: entry.bytes, lastUsedAt: index })),
      { maxEntries, maxBytes: limitBytes() },
    );
    for (const key of evicted) {
      entries.delete(key);
      store?.remove(key);
    }
  }

  function remove(key) {
    const hit = entries.get(key);
    if (hit) {
      entries.delete(key);
    }
    store?.remove(key);
  }

  function keyOf(args) {
    const version = args.version ?? (versionOf ? versionOf(args) : null);
    return { key: detailKeyOf({ ...args, version }), version };
  }

  function fromStore(key, version) {
    const stored = store?.read(key);
    if (!stored) return null;
    if (stored.expiresAt <= now() || (versionOf && stored.version !== version)) {
      store.remove(key);
      return null;
    }
    entries.set(key, stored);
    evict();
    return stored.result;
  }

  function load(args, fetcher, { kind, writeOnlyIfAbsent = false }) {
    const { key, version } = keyOf(args);
    const hit = entries.get(key);
    if (hit) {
      if (hit.expiresAt <= now() || (versionOf && hit.version !== version)) {
        remove(key); // 过期或来源/权限/版本已变：安全失效，重新取
      } else {
        entries.delete(key);
        entries.set(key, hit); // 只刷新 LRU 次序；expiresAt 不续期
        evict();
        return Promise.resolve(hit.result);
      }
    }
    const stored = fromStore(key, version);
    if (stored) return Promise.resolve(stored);
    const pending = inflight[kind].get(key);
    if (pending) return pending;
    const gen = generation;
    const job = fetcher(args)
      .then((result) => {
        const currentVersion = versionOf ? versionOf(args) : (args.version ?? null);
        // 在途期间版本已变：旧结果不得写成新版本缓存。
        if (result.ok && result.cacheable !== false && gen === generation && currentVersion === version
          && !(writeOnlyIfAbsent && entries.has(key))) {
          const entry = {
            result,
            bytes: result.body.byteLength,
            expiresAt: now() + ttlMs,
            version,
          };
          entries.set(key, entry);
          evict();
          store?.write(key, entry);
          enforceStore();
        }
        return result; // 失败不入缓存（下次重试）
      })
      .finally(() => inflight[kind].delete(key));
    inflight[kind].set(key, job);
    return job;
  }

  function get(args) {
    return load(args, fetchPreview, { kind: 'detail' });
  }

  // 预取＝同一缓存的普通取图（走共享图片池），不暴露结果；重复预取命中在途/已缓存即返回。
  // 当前详情已在途时预取直接等它，不再另起普通取图。
  function prefetch(args) {
    const { key } = keyOf(args);
    const detail = inflight.detail.get(key);
    if (detail) {
      detail.catch(() => {});
      return;
    }
    load(args, fetchPrefetch, { kind: 'prefetch', writeOnlyIfAbsent: true }).catch(() => {
      /* 预取失败不产生用户可见状态；结果本身已由 get 如实返回给真实消费者 */
    });
  }

  // 进程退出：丢弃全部内存条目；在途 Promise 继续由进程终止回收。store 中的已校验
  // 完成条目不受退出清理影响（seq 106/109）。
  function clear() {
    generation += 1;
    entries.clear();
  }

  enforceStore();

  return { get, prefetch, clear };
}
