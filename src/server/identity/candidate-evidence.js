export const LOCAL_WORK_EVIDENCE = Object.freeze({
  verified: 'local_work_author',
  candidate: 'local_work_candidate',
});
// 同一作品回链的身份＝source + workId + url：两个本地作品回链同一目标仍是两条事实，
// 只有同作品同 URL 才视为同一条；其余证据（主页互链、跨站链接等）按 kind + url 去重。
export function evidenceIdentity(item) {
  return item.workId === undefined
    ? `${item.kind}\u0000${item.url}`
    : `${item.source}\u0000${item.workId}\u0000${item.url}`;
}

// 同一待审候选再次被观察到时合并证据：已核实的外链不得因候选先入队而丢失。
// 去重口径是身份而非等级：同一作品只保留先出现的一条，调用方把高等级证据放在前面。
export function mergeEvidence(...lists) {
  const merged = [];
  for (const list of lists) {
    for (const item of list) {
      if (!merged.some((entry) => evidenceIdentity(entry) === evidenceIdentity(item))) merged.push(item);
    }
  }
  // 缺来源的线索不能指认本地作品。相同编号和链接已有完整记录时只留完整项，
  // 不从目标 URL 推断本地平台，也不合并来自不同已知平台的作品。
  return merged.filter((item) => item.kind !== LOCAL_WORK_EVIDENCE.candidate || item.source
    || !merged.some((other) => other.source && other.workId === item.workId && other.url === item.url));
}
