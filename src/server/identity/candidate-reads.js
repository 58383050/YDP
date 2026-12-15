// 绑定候选的只读面（seq 1046）：尚待人工确认或否认的弱关联候选。写入仍只经 repository.js。
export function candidateView(candidate) {
  if (!candidate) return candidate;
  return { ...candidate, evidence: candidate.evidence.filter((item) => item?.kind !== 'catalog_tag') };
}

export function createCandidateReads(db) {
  function managedFolderName(artistId) {
    return db.prepare('SELECT rel_path FROM artist_folder WHERE artist_id = ?').get(artistId)?.rel_path ?? null;
  }
  function candidateEvidence(artistId, evidence) {
    return evidence.filter(item => item.kind !== 'folder_name' || item.name === managedFolderName(artistId));
  }
  return {
    managedFolderName,
    candidateEvidence,
    getCandidate(id) {
      const row = db.prepare(`SELECT id, artist_id, account_uid, platform, display_name, evidence, status
        FROM binding_candidate WHERE id = ?`).get(id);
      if (!row) return null;
      return { ...row, evidence: candidateEvidence(row.artist_id, JSON.parse(row.evidence)) };
    },
    listArtistCandidates(artistId) {
      return db.prepare(`SELECT id, platform, account_uid, display_name, evidence, status
        FROM binding_candidate WHERE artist_id = ?`).all(artistId)
        .map((row) => ({ ...row, evidence: candidateEvidence(artistId, JSON.parse(row.evidence)) }));
    },
    listPending() {
      return db.prepare(`SELECT c.id, c.artist_id AS artistId,
          c.platform, c.account_uid AS accountUid, c.display_name AS displayName
        FROM binding_candidate c
        WHERE c.status = 'pending' ORDER BY c.id`).all()
        .map(({ id, ...preview }) => ({ id, preview }));
    },
  };
}
