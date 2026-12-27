// 账号绑定触发的历史作品回捞（GM-012 seq 594 作业面；方案卷一 §1.1）。
// 准入与去重调用 works/admission.js 同一权威实现（594 (1)，无第二套）；
// 触发＝账号绑定完成回调（组合根 main.js 注入，§1.3）；无独立「手工导入历史」通道（594 (5)）。
// 历史记录的获取（fetchRecords）由来源适配层提供（M3 接线）；本文件只负责作业循环：
// 逐条经 admission 准入、汇总结果。门控（GM-324/325）将来在 admission 上游拦截（B04），本批不建钩子。

import { setImmediate } from 'node:timers/promises';
import { createVisitAdmission } from './metadata.js';

export function createBackfill(db, { now = Date.now, onTags, recordPageFacts } = {}) {
  const admission = createVisitAdmission(db, { now, onTags });

  // runBackfill(platform, fetchRecords)：fetchRecords() 返回来源记录数组（响应自带字段）。
  // 返回逐条准入结果；任何一条失败即上抛（不静默丢弃，不产生部分不可见状态——准入逐条事务）。
  // recordPageFacts：组合根注入的可选回调（construction-plan.md:132/:775 同型接缝），实现在
  // crawl 侧；本文件不 import crawl、不改准入判定分支，只在成功取得 P 页全集后登记既成事实。
  async function runBackfill(platform, fetchRecords) {
    const records = await fetchRecords(platform);
    const results = [];
    for (const record of records) {
      // Yield only between committed visits, retaining the order of cross-source matches.
      if (results.length && results.length % 16 === 0) await setImmediate();
      results.push(admission.admitSourceRecord(record, { now: now() }));
    }
    // 259/E02：成功取得 P 页全集（record.pages 为数组，与 engine.processRecord 的 known 判定
    // 同一条件；versioned／revisited／independent 都算，pagesPending／pages=null 不算）→ 经回调
    // 落 page_facts_known 事实。真实页事实已由 admission 落库，回调只收 { workId, source }。
    for (let i = 0; i < records.length; i += 1) {
      const record = records[i];
      if (record.source === 'P' && Array.isArray(record.pages)) {
        recordPageFacts?.({ workId: results[i].workId, source: record.source });
      }
    }
    return {
      platform,
      total: results.length,
      revisited: results.filter((r) => r.result === 'revisited').length,
      versioned: results.filter((r) => r.result === 'versioned').length,
      independent: results.filter((r) => r.result === 'independent').length,
      mergedPage: results.filter((r) => r.result === 'merged_page').length,
      pagePending: results.filter((r) => r.result === 'work_linked_page_pending').length,
      results,
    };
  }

  return { runBackfill };
}
