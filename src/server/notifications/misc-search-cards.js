const NETWORK_CODE = 'misc_search_source_failed';
const NO_EVIDENCE_CODE = 'misc_search_no_evidence';
export function miscSearchCards({ failures = [] } = {}) {
  const grouped = new Map();
  for (const failure of failures) {
    const kind = failure.status === 'no_match' ? 'no_evidence' : 'source_failed';
    const key = `${failure.imageId}:${kind}`;
    const card = grouped.get(key) ?? { imageId: failure.imageId, kind, count: 0, target: { kind: 'misc-search-image', batchId: failure.batchId ?? 0, imageId: failure.imageId } };
    card.count += 1;
    grouped.set(key, card);
  }
  return [...grouped.values()].map((card) => ({ ...card, code: card.kind === 'no_evidence' ? NO_EVIDENCE_CODE : NETWORK_CODE }));
}
