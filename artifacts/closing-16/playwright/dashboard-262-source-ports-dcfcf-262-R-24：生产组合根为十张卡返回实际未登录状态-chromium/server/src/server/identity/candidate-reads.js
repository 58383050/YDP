// 绑定候选的只读面（seq 1046）：尚待人工确认或否认的弱关联候选。写入仍只经 repository.js。
export function candidateView(candidate) {
  if (!candidate) return candidate;
  return { ...candidate, evidence: candidate.evidence.filter((item) => item?.kind !== 'catalog_tag') };
}

export function createCandidateReads(db) {
  return {
    listPending() {
      return db.prepare("SELECT id FROM binding_candidate WHERE status = 'pending' ORDER BY id").all();
    },
  };
}
