// B05 M5 发布前相似接缝（GM-300）：ref 作品各页 × 同画师已准入全集必要对，经统一 EXEC 逐对落账。
// 封面获取（coverOf）与事实读面（factsOf）由 @B06 组合根注入；未就位不构造（runner 同门）。

import { setImmediate as yieldTurn } from 'node:timers/promises';
import { createSiteQueue } from '../platform/site-queue.js';
import { iterateNecessaryPairs } from './pairing.js';

// 问题：warmAdmitted 无限制同时预热全画师封面会触发 EMFILE 和内存尖峰；改为 8 并发池逐批预热
export const WARM_ADMITTED_CONCURRENCY = 8;

export function createSimilarityAdmission({ executor, admittedPagesOf, scanAdmittedPages = admittedPagesOf, artistOf, coverOf, listSelection }) {
  const scheduleRead = createSiteQueue(1, listSelection);
  // @state-holder admission-fingerprint-cache — bounded (workId#pageKey -> 2KB fp) cache shared across admissions, invalidated on cover publish.
  // 问题：入库实时比对原先每新进一张图都重读同画师全部旧图封面并重算 SHA-256；按作品页键复用 2KB 指纹并在封面更新时失效。
  const fingerprintCache = new Map();
  function invalidateCover(detail) {
    const workId = detail?.workId;
    if (workId == null) return;
    if (detail?.pageKey != null) {
      fingerprintCache.delete(`${workId}#${detail.pageKey}`);
      fingerprintCache.delete(`${workId}#`);
      return;
    }
    const prefix = `${workId}#`;
    for (const key of fingerprintCache.keys()) {
      if (key.startsWith(prefix)) fingerprintCache.delete(key);
    }
  }
  // 必要对逐对交统一 EXEC；任一对未落账（含在途失败）即为未完成——如实返回 false，
  // 不吞错、不记恒真计数（最高要求 4：判定必须可能为假）。
  async function runNecessaryPairs(pairs, context) {
    try {
      let batch = [];
      for (const pair of pairs) {
        batch.push(pair);
        if (batch.length < 32) continue;
        await executor.ensureBatch(batch, context);
        batch = [];
        await yieldTurn();
      }
      if (batch.length) await executor.ensureBatch(batch, context);
      return { ok: true };
    } catch (error) {
      return error?.code === 'cover_pending'
        ? { ok: false, pendingWorks: error.workIds }
        : { ok: false };
    }
  }
  return {
    warmAdmitted(artistId, pages = admittedPagesOf(artistId)) {
      if (pages == null) return Promise.resolve();
      const list = Array.isArray(pages) ? pages : [...pages];
      if (list.length === 0) return Promise.resolve();
      let cursor = 0;
      const workerCount = Math.min(WARM_ADMITTED_CONCURRENCY, list.length);
      const workers = Array.from({ length: workerCount }, async () => {
        while (cursor < list.length) {
          const page = list[cursor++];
          try {
            await coverOf(page);
          } catch {
            /* 后台预热不抛出未捕获拒绝 */
          }
        }
      });
      return Promise.all(workers).then(() => undefined);
    },
    async similarity(ref) {
      const artistId = artistOf(ref.workId);
      if (artistId == null) throw new Error('artist_not_found');
      const pages = await scheduleRead('admission', async () => {
        await yieldTurn();
        return scanAdmittedPages(artistId, ref.crawlRoundId);
      }, artistId);
      // 页身份不可得（读面未就绪或本作品自身无具名页身份）不得当成「空页集」跑出成功：沿用既有失败语义返回 false。
      if (pages == null) return { ok: false };
      const requiredPages = pages.filter((page) => page.workId === ref.workId);
      if (requiredPages.length === 0) return { ok: false };
      const pairs = iterateNecessaryPairs({ requiredPages, peerPages: pages });
      return runNecessaryPairs(pairs, {
        artistId, roundId: null, origin: 'admission', continueOnPeerUnavailable: ref.workId, fingerprintCache,
      });
    },
    invalidateCover,
  };
}
