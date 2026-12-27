import { CONSTANTS } from '../similarity/comparator.js';

export function pickRepresentative(members) {
  const known = members.filter((member) => Number.isFinite(member.width) && Number.isFinite(member.height));
  const pool = known.length ? known : members;
  return [...pool].sort((a, b) => (b.width ?? 0) * (b.height ?? 0) - (a.width ?? 0) * (a.height ?? 0) || String(a.imageId).localeCompare(String(b.imageId), undefined, { numeric: true }))[0] ?? null;
}
export function planClusterQueries(clusters) {
  return clusters.map((cluster) => {
    const representative = pickRepresentative(cluster.members);
    return { ...representative, clusterId: cluster.id, memberImageIds: cluster.members.map((member) => member.imageId) };
  });
}
void CONSTANTS;
