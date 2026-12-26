// 页身份唯一推导点（seq 646 一页一卡；二审 r8 §2「准入页与本地选档共用导出边界」）。
// 问题＝「一个作品有哪些图片页」：输出全部随本模块存亡，不读 local_file、不读抓取轮。
// 已准入页并集（683）是另一问题，归 admitted-pages.js 并只消费本模块导出；
// 卡片本地文件事实（696/726/736/738）归 repository.js。三者互不借用导出面。

import { createVersions } from '../platform/works/versions.js';

export function createPageIdentity({ db }) {
  const versionsRepo = createVersions(db);

  // 页事实行集只由 versions.js 投影（含 row id，供「当前版本行」判定），本文件不重映射列名。
  const versionRowsOf = (workId) => versionsRepo.versionRows(workId);
  const versionRowsByWorkIds = (workIds) => versionsRepo.versionRowsByWorkIds(workIds);

  // distinct page_key（NULL＝单页卡）；已发布卡片与候选行共用，页身份不得有第二套算法。
  function pageKeysOf(versionRows) {
    return [...new Set(versionRows.map((v) => v.pageKey))];
  }

  return { versionRowsOf, versionRowsByWorkIds, pageKeysOf };
}
