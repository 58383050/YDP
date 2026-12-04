// 画师身份观测的唯一去重键：同一 (来源, 查找键, 实际出口) 一轮作业只问一次。
// 查找键：P 用 UID；Y/D 用名字。出口未定时归入 direct，不与其他口合并。
export function observationKey(platform, { uid, name } = {}, port = null) {
  const key = platform === 'P' ? `uid:${uid ?? ''}` : `name:${name ?? ''}`;
  return `${platform}|${key}|${port ?? 'direct'}`;
}

// 观测表的唯一入口：装配显式交表，缺表即失败——消费者不得各自新建第二张表。
export function requireObservationTable(observations) {
  if (!(observations instanceof Map)) throw new TypeError('artist_observation_table_required');
  return observations;
}
