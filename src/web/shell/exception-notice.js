// seq 188/191/195：异常筛选新增画师的右侧通知卡（D017：普通区）。
// 只把「本次真正新进入异常集合的不同画师」这一条事实转成既有通知模型的一张卡；
// 展示/未读/分组/清理/重启重建全部交给 notification-model（N01—N19），
// 不另设本提示专属时限，也不因点击而清除。
// 分区与标题仍取服务端 zone-registry 的唯一数据面（与 A01 同法），不在此另立一份文案。
import { labelOf, notificationRank, zoneOf } from '../../server/notifications/zone-registry.js';

const CODE = 'G199';

export function exceptionNewCard(batch) {
  const ids = Array.isArray(batch?.ids) ? [...new Set(batch.ids)] : [];
  if (ids.length === 0) return null;
  return {
    code: CODE,
    key: `${CODE}:exception-new`,
    label: labelOf(CODE),
    zone: zoneOf(CODE),
    rank: notificationRank(CODE),
    // 新批次＝新状态：既有 mergeEntry 据此判为需要重新未读的变化（N19）。
    state: `batch:${batch.seq}`,
    count: ids.length,
    lastAt: batch.at ?? null,
    // 名单与该次新增事件绑定：卡被替换时名单一起替换，不混入之前已存在的异常画师。
    target: { kind: 'exception-new', ids },
  };
}
