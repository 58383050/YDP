import { normalizePair } from '../similarity/pairing.js';

export function normalizeImportedPair(_db, row) {
  const pair = normalizePair({
    workId: row.work_id,
    pageKey: row.page_key,
    peerWorkId: row.peer_work_id,
    peerPageKey: row.peer_page_key,
  });
  if (!pair) throw new Error('invalid_similarity_pair');
  return {
    ...row,
    work_id: pair.leftPage.workId,
    page_key: pair.leftPage.pageKey,
    peer_work_id: pair.rightPage.workId,
    peer_page_key: pair.rightPage.pageKey,
  };
}
