// 审核单卡片的派生与判定纯函数（seq 492/493/497/B01）：无 Vue 依赖、无 DOM 依赖。
// 组件（ReviewItem.vue）只保留渲染与事件接线；kind 的展示分组、参数组映射、撤销/执行可见性
// 判定与结论 payload 组装在此唯一表示，不构成第二份 kind 判定。

// verdict/结论动作只消费既有端点（#4/#5 与 497 执行面）；verdict 枚举唯一权威＝
// 服务端 review.js VERDICTS，选项与服务端契约一致（confirm/pause/other_note），
// 中文文案＝UI 显示层（494 用「暂不处理」），不构成第二份 kind 判定。
const KIND_BADGE = [
  // 三色 tag 构件（原件 66 行 .img_meta_tag_list .img_detail_tag.tag_type_*）：
  // 画师/归属类、来源类、其他类——只是展示分组，不是第二份 kind 判定。
  ['work_owner_pending', 'work_coop', 'artist_label', 'account_ownership', 'society_tag_conflict'],
  ['source_link', 'source_conflict'],
];

export function badgeClass(kind) {
  if (KIND_BADGE[0].includes(kind)) return 'review-item__kind--artist';
  if (KIND_BADGE[1].includes(kind)) return 'review-item__kind--source';
  return 'review-item__kind--other';
}

// B01：kind → 参数组映射（与服务端 applyConfirm 各 case 的 payload 契约一一对应）。
// 参数行的可见性由 kind 唯一决定；无参 kind（source_conflict 裁决关闭、file_repair 清单批准）无输入。
const KIND_PARAMS = {
  work_owner_pending: 'work',
  work_coop: 'work',
  artist_label: 'label',
  source_link: 'link',
  account_ownership: 'account',
  society_tag_conflict: 'society',
};

export function paramGroupOf(kind) {
  return KIND_PARAMS[kind] ?? null;
}

export function statusLabelOf(status) {
  return status === 'resolved' ? '已解决' : '待核';
}

// 撤销按钮只对「最新已生效且非 undo 记录」可见（undo 行无 before 可恢复，
// 服务端对 undo 行二次撤销 409 not_undoable——界面不提供该不可达入口）。
export function canUndo(latestDecision) {
  return (
    latestDecision &&
    latestDecision.status === 'applied' &&
    latestDecision.verdict !== 'undo'
  );
}

// 497：kind=file_repair 且最新结论为已生效 confirm → 执行按钮（携批准 decision id）。
export function canRepair(kind, latestDecision) {
  return (
    kind === 'file_repair' &&
    latestDecision &&
    latestDecision.status === 'applied' &&
    latestDecision.verdict === 'confirm'
  );
}

// B01：本卡参数 → 结论 payload（与服务端 applyConfirm 各 case 契约对应）。
// file_repair 无自由参数，批准只携界面所见清单摘要（G518：服务端按摘要校验它与待批准清单一致）。
export function buildDecisionPayload(kind, paramGroup, params, repairPlan) {
  if (kind === 'file_repair') {
    return { planDigest: repairPlan?.digest };
  }
  switch (paramGroup) {
    case 'work':
      return {
        mainArtistId: params.mainArtistId,
        participants: String(params.participants ?? '')
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isInteger(n) && n > 0),
      };
    case 'label':
      return { action: params.labelAction, correctArtistId: params.correctArtistId, wrongArtistId: params.wrongArtistId };
    case 'link':
      return { action: params.linkAction, yid: params.yid, pid: params.pid, correctPid: params.correctPid };
    case 'account':
      return { artistId: params.artistId, platform: params.platform, accountUid: params.accountUid, displayName: params.displayName || undefined };
    case 'society':
      return { societyId: params.societyId };
    default:
      return {};
  }
}
