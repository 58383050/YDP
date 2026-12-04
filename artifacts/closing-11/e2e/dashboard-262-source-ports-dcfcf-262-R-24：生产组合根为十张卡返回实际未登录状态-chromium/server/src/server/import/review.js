// Platform PIDs and source identifiers are stable across databases.
const ID_TARGET = Object.freeze({
  artistId: 'artist',
  mainArtistId: 'artist',
  wrongArtistId: 'artist',
  participants: 'artist',
  societyId: 'society',
  archiveSocietyId: 'society',
  workId: 'work',
  peerWorkId: 'work',
  undoOf: 'review_decision',
});

function remapKnown(value, idOf, target) {
  if (Array.isArray(value)) return value.map(entry => remapKnown(entry, idOf, target));
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value)
      .map(([key, entry]) => [key, remapKnown(entry, idOf, ID_TARGET[key])]));
  }
  if (target && Number.isInteger(value)) return idOf(target, value);
  return value;
}

export function remapReviewJson(fields) {
  return (_db, row, idOf) => {
    const updated = { ...row };
    for (const field of fields) {
      if (updated[field] != null) updated[field] = JSON.stringify(remapKnown(JSON.parse(updated[field]), idOf));
    }
    return updated;
  };
}
