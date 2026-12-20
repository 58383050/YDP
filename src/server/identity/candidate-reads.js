// 绑定候选的只读面（seq 1046）：尚待人工确认或否认的弱关联候选。写入仍只经 repository.js。
export const PARTICIPANT = 'participating_artist';

export function onlyParticipation(evidence) {
  return evidence.some(item => item.kind === PARTICIPANT)
    && evidence.every(item => ['catalog_tag', PARTICIPANT].includes(item.kind));
}

export const REVIEW_READY = 'binding_review_ready';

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
      const rows = db.prepare(`SELECT c.id, c.artist_id AS artistId, c.platform,
          c.account_uid AS accountUid, c.display_name AS displayName, c.evidence,
          r.subject IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM account a WHERE a.artist_id = c.artist_id AND a.platform = c.platform
              AND a.account_uid = c.account_uid AND a.status <> 'archived'
          ) AS ready
        FROM binding_candidate c LEFT JOIN identity_event r
          ON r.kind = ? AND r.subject = 'binding_candidate:' || c.id AND r.detail = CAST(c.artist_id AS TEXT)
        WHERE c.status = 'pending' ORDER BY c.id`).all(REVIEW_READY);
      return rows.filter(row => {
        const evidence = JSON.parse(row.evidence);
        return !onlyParticipation(evidence) && (row.ready || evidence.some(e => e.kind === 'manual_split'));
      }).map(({ id, evidence, ready, ...preview }) => ({ id, preview }));
    },
  };
}
