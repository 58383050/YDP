// 203（MP03=C）：P 基本详情与逐页必要信息是两项事实，分开记录（互不代替）。
// 写侧＝engine 的 p_valid_detail 事件；读侧＝task-event-repository 的 pixivDetailFacts
// （counters 的本轮有效详情/基本详情/逐页完成度统计）。移走本单的来源进度投影，
// 这条事件事实与最近一轮消费仍成立——职责独立于「当前任务来源进度」。
export function pixivDetailFact(record) {
  return {
    pid: record.sourcePid,
    sourcePid: record.onlineValidDetail ? record.sourcePid : null,
    basic: record.basicDetail === true,
    pagesComplete: record.pagesComplete ?? null,
    pagesTotal: record.pagesTotal ?? null,
  };
}
