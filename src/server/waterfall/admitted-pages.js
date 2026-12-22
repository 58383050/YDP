// seq 683 已准入未发布＋既有已发布全集（§2.1 WF/REPO:admittedPagesOf 的派生；消费方＝SIM/ADMIT）。
// 问题＝「这位画师当前一轮抓取与已发布集合里有哪些页」：输出只有准入页并集。
// 页身份只经 page-identity.js 导出取、编码只经 clusterKey（不另写第二套算法），本地文件一概不读；
// 当前轮与候选行只经抓取域导出接口（latestTaskRoundForArtist／gates.pendingSet），不复刻其判定。

import { setImmediate as yieldTurn } from 'node:timers/promises';
import { displaySourceOf, imagePicker, postedAtOf } from './display-source.js';
import { clusterKey } from '../similarity/cluster.js';

export function createAdmittedPages({ released, gates, crawlRepo, priority, pageIdentity }) {
  const { crawlRowOf, listReleased, sourcesOf } = released;
  const { versionRowsOf, pageKeysOf } = pageIdentity;

  // 页身份按真实读面逐页产出：一页一身份，多页各自身份；取不到页事实 → null（未就绪，
  // 由消费方按既有失败语义报失败，不回落单个 null 页冒充成功）。
  function* scan(artistId, roundId = crawlRepo.latestTaskRoundForArtist(artistId)) {
    const candidates = roundId == null
      ? []
      : gates.pendingSet(roundId, artistId);
    const published = listReleased(artistId);
    let processed = 0;
    const identities = new Map();
    const add = (page) => {
      const key = clusterKey(page);
      if (!identities.has(key)) identities.set(key, page);
    };
    let hasUnresolvedPixiv = false;
    let resolvedCandidates = 0;
    for (const candidate of candidates) {
      if (++processed % 32 === 0) yield;
      const row = crawlRowOf(candidate);
      // 页身份只取具名页（seq 646 一页一卡）：P 源待定行 page_key=NULL 不携带页身份，不拿它
      // 冒充单页；单条待定 P 作品跳过不毒化同画师其他已有页身份的候选作品，若本轮无任何已定候选才返回 null。
      // Y/D 单图帖本就 page_key=NULL，其单页身份就是 null（一页一卡，不压缩）。
      const named = pageKeysOf(versionRowsOf(row.workId)).filter((pageKey) => pageKey != null);
      if (row.source === 'P' && named.length === 0) {
        hasUnresolvedPixiv = true;
        continue;
      }
      resolvedCandidates += 1;
      const postedAt = postedAtOf(sourcesOf(row.workId), row.source);
      for (const pageKey of named.length > 0 ? named : [null]) {
        add({ workId: row.workId, pageKey, postedAt, source: row.source });
      }
    }
    // 已发布页身份只由页事实与发布行推出，不读本地文件：本地选档变化不得牵动准入页并集。
    const pick = published.length && imagePicker(priority.orderFor('image'));
    for (const row of published) {
      if (++processed % 32 === 0) yield;
      const sources = sourcesOf(row.workId);
      const displaySource = displaySourceOf(sources, pick);
      const postedAt = postedAtOf(sources, displaySource);
      for (const pageKey of pageKeysOf(versionRowsOf(row.workId))) {
        add({ workId: row.workId, pageKey, postedAt, source: displaySource });
      }
    }
    if (resolvedCandidates === 0 && hasUnresolvedPixiv) return null;
    return [...identities.values()];
  }

  function admittedPagesOf(artistId, roundId) {
    const iterator = scan(artistId, roundId);
    let step = iterator.next();
    while (!step.done) step = iterator.next();
    return step.value;
  }

  async function scanAdmittedPages(artistId, roundId) {
    const iterator = scan(artistId, roundId);
    for (;;) {
      const step = iterator.next();
      if (step.done) return step.value;
      await yieldTurn();
    }
  }

  return { admittedPagesOf, scanAdmittedPages };
}
