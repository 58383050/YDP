import { onlyParticipation, REVIEW_READY } from './candidate-reads.js';

const subjectOf = id => 'binding_candidate:' + id;

// 完整核查结束后将本轮仍未解决的候选交给人工。通知不随其他候选被处理而撤回。
export function finishCandidateReview(repo, artistId, platform) {
  const pending = repo.listArtistCandidates(artistId).filter(row => row.status === 'pending'
    && !onlyParticipation(row.evidence) && (!platform || row.platform === platform));
  // 无本地查证轮次的直接候选，一次给出多个明确账号时一并交给用户。
  if (platform && pending.length < 2) return false;
  let changed = false;
  for (const row of pending) {
    const subject = subjectOf(row.id);
    if (repo.hasEvent(REVIEW_READY, subject, String(artistId))) continue;
    repo.addEvent(REVIEW_READY, subject, String(artistId));
    changed = true;
  }
  return changed;
}
