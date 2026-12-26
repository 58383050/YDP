import { parseFileIdentity } from '../library/naming.js';

export function fileBelongsToCard(file, sources, pageIndex) {
  if (file.versionId != null && sources.some(version => version.id === file.versionId)) return true;
  const identity = parseFileIdentity(file.rel_path.split('/').pop());
  if (!identity) return false;
  const { source, sourcePid } = identity;
  return sources.some(row => row.source === source && String(row.sourcePid) === sourcePid)
    && (source !== 'P' || identity.pageIndex === pageIndex);
}
