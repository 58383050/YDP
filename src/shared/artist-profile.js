export function booruArtistUrl(platform, id, origin) {
  if (platform === 'Y') return `${origin ?? 'https://yande.re'}/artist/show/${encodeURIComponent(id)}`;
  if (platform === 'D') return `${origin ?? 'https://danbooru.donmai.us'}/artists/${encodeURIComponent(id)}`;
  return null;
}

export function pixivArtworksUrl(url) {
  if (typeof url !== 'string' || !url) return url ?? null;
  return url.replace(/^(https?:\/\/(?:www\.)?pixiv\.net\/(?:[a-z]{2}\/)?users\/\d+)\/?$/i, '$1/artworks');
}

export function candidateProfile({ platform, accountUid }) {
  if (!/^[1-9]\d*$/.test(accountUid)) return null;
  return platform === 'P' ? `https://www.pixiv.net/users/${accountUid}` : booruArtistUrl(platform, accountUid);
}
