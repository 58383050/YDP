// 新站点入流前端纯函数投影与显式已看水位提交（fetch 首参保持 '/api/...' 字面量）。
const SOURCE_SHORT = Object.freeze({
  TWITTER: 'TW',
  BLUESKY: 'BS',
  BILIBILI: 'BI',
  PIXIV: 'P',
  P: 'P',
  Y: 'Y',
  D: 'D',
  G: 'G',
  R34: 'R34',
  S: 'S',
});

export function shortSourceLabel(source) {
  const key = String(source ?? '').toUpperCase();
  return SOURCE_SHORT[key] ?? key;
}

export function formatSourceList(sources) {
  return [...new Set((sources ?? []).map(shortSourceLabel).filter(Boolean))].join('/');
}

export function formatNewSiteBadge(newSiteWorks) {
  if (!newSiteWorks || !(newSiteWorks.count > 0)) return '';
  const sources = (newSiteWorks.sources ?? []).map(shortSourceLabel).filter(Boolean);
  const label = sources.length === 1 ? sources[0] : '新站';
  return `${label} +${newSiteWorks.count}`;
}

function currentViewingArtistRow(artists, viewingArtistId) {
  const list = artists ?? [];
  if (Number.isInteger(viewingArtistId) && viewingArtistId > 0) {
    return list.find((row) => row.artistId === viewingArtistId) ?? null;
  }
  const selected = list.filter((row) => row.selected === true);
  return selected.length === 1 ? selected[0] : null;
}

export function summarizeScopeNewSite({ artists, viewingArtistId, viewingSocietyId }) {
  if (viewingSocietyId != null) return null;
  const row = currentViewingArtistRow(artists, viewingArtistId);
  const info = row?.newSiteWorks;
  if (!info || !(info.count > 0)) return null;
  return {
    count: info.count,
    artistIds: [row.artistId],
    maxReleasedAt: Number.isFinite(info.maxReleasedAt) ? info.maxReleasedAt : 0,
    sources: [...new Set(info.sources ?? [])].sort(),
  };
}

export function hasPendingNewSiteForScope({ artists, viewingArtistId }) {
  const scoped = Number.isInteger(viewingArtistId) && viewingArtistId > 0
    ? (artists ?? []).filter((row) => row.artistId === viewingArtistId)
    : (artists ?? []).filter((row) => row.selected === true);
  return scoped.some((row) => row?.hasPendingNewSite === true);
}

export async function ackNewSite({ artistIds, upToReleasedAt }) {
  const res = await fetch('/api/waterfall/new-site/ack', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ artistIds, upToReleasedAt }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function visibleNewSiteBanner({ summary, page, ackedByArtist }) {
  if (!summary || page <= 1) return null;
  const artistId = summary.artistIds[0];
  return (ackedByArtist?.[artistId] ?? 0) >= summary.maxReleasedAt ? null : summary;
}

export function ackNewSiteQuietly({ artistIds, upToReleasedAt, markAcked }) {
  if (!artistIds?.length || upToReleasedAt == null) return;
  markAcked(artistIds, upToReleasedAt);
  ackNewSite({ artistIds, upToReleasedAt }).catch(() => {});
}
