// 重扫/补扫队列（seq 624—634 主落点 Q，方案 §8.3）。
// 自动恢复账号补扫与人工全量重扫共用同一队列（633，rescan_queue 是唯一队列存储，
// 无第二套队列）；FIFO 按确认提交先后（631）；同画师重复提交合并、保留最早排队位（626/634）；
// 已确认排队无取消入口（627——本模块无取消/移除导出，627 负向断言的核验位之一）。
// 本文件只承载「提交」与「重启恢复」两个队列自有语义；认领（claimNextRescan）/
// 失败回队（promoteFailedRescan）的写路径在 repository（唯一写者）；执行循环在 engine，
// 由组合根在 B05/B06 交付时构造并调用（M1 未接组合根，本文件不调用 engine——
// 方案 §3.3 L131 登记 queue → engine#enqueueRescan 的调用边随组合根接线落地）。
export function createRescanQueue({ repository, clock }) {
  return {
    // 625/626/634：提交（同画师合并保留最早位）。返回 { entry, merged }。
    submit(artistId) {
      return repository.enqueueRescan({ artistId, now: clock() });
    },

    // 628：重启后等待中的全量重扫自动恢复排队执行且保持队列顺序——
    // running（进程中断残留）/failed_retryable 全部回 queued；id 序即原队列序，不重排。
    recover() {
      for (const entry of repository.listRescanByStatus(['running', 'failed_retryable'])) {
        repository.updateRescan(entry.id, { status: 'queued' });
      }
    },
  };
}
