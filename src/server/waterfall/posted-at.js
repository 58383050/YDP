// 作品／来源行的展示日期（seq 642/755：DPY 边界、排序与准入页共用同一日期事实）。
// 问题＝按展示来源选出 work_source 行并取其 posted_at；有效性判定只在 display-source。
// 与卡片本地文件选择无依赖：无任何本地文件时日期照常出料（独立事实边界）。

import { displaySourceOf, postedAtOf as postedAtOfRow } from './display-source.js';

export function createPostedAt({ released, priority }) {
  // 作品展示来源日期（唯一实现＝display-source:postedAtOf；本文件不另判有效性）。
  // 问题：原先无参 released.listReleased().find(...) 全库扫 17 万+行只为查 1 件作品；改为索引单行查询 releasedOf。
  function postedAtOfWork(workId) {
    const row = typeof released.releasedOf === 'function'
      ? released.releasedOf(workId)
      : released.listReleased().find((entry) => entry.workId === workId);
    if (!row) return null;
    const sources = released.sourcesOf(workId);
    return postedAtOfRow(sources, displaySourceOf(sources, priority.pick));
  }

  function postedAtOfSource({ workId, source }) {
    return postedAtOfRow(released.sourcesOf(workId), source);
  }

  return { postedAtOf: postedAtOfWork, postedAtOfSource };
}
