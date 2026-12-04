// 身份冲突检测：只读输出，不进入绑定写入路径（58）。
// 判定键、有效集、阈值与分组边界只在 repository.listConflictRows 一处；
// 本文件只把仓储已分好组的 members 组装成输出形状，不重算分组键、不自行分桶。

export function detectConflicts(repo, key) {
  return repo.listConflictRows(key).map((group) => ({
    platform: group.platform,
    accountUid: group.accountUid,
    artists: [...new Set(group.members.map((m) => m.artist_id))].map((artistId) => ({
      artistId,
      name: repo.currentName(artistId),
    })),
    evidence: group.members.map((m) => ({
      accountId: m.id,
      artistId: m.artist_id,
      displayName: m.display_name,
      origin: m.binding_origin,
      // 58：客观归属证据取账号行落库的证据；无证据的账号为空数组，不编造。
      evidenceItems: m.bindingEvidence,
    })),
  }));
}
