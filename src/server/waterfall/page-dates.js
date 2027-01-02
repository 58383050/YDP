// B06 M1 整改 T4（根因 C，756/DPY）：已准入页的发布日期读面。
// 问题＝「已发布集合内某画师某平台的页身份与该页发布日期」，输出只有页身份与日期。
// 本卡原图选档是另一问题（repository.js），移走本地文件选择本模块照常出料；
// DPY 边界计算只消费本模块，不先走 cardsOf。日期取 display-source 的唯一选行口径。

import { postedAtOf } from './display-source.js';

export function createPageDates({ released, pageIdentity }) {
  const { versionRowsOf, pageKeysOf } = pageIdentity;
  const { listReleased, sourcesOf } = released;

  function pagesOf({ artistId, source }) {
    // 问题：原先调无参 listReleased() 拉全库再按 artistId 过滤；改为直接传 artistId 命中 idx_crawl_work_artist_release。
    return listReleased(artistId)
      .filter((row) => row.artistId === artistId)
      .flatMap((row) => {
        const sources = sourcesOf(row.workId);
        if (!sources.some((entry) => entry.source === source)) return [];
        const postedAt = postedAtOf(sources, source);
        return pageKeysOf(versionRowsOf(row.workId)).map((pageKey) => ({
          workId: row.workId,
          pageKey,
          postedAt,
        }));
      });
  }

  return { pagesOf };
}
