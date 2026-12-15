export function booruArtistUrl(platform, id, origin) {
  if (platform === 'Y') return `${origin ?? 'https://yande.re'}/artist/show/${encodeURIComponent(id)}`;
  if (platform === 'D') return `${origin ?? 'https://danbooru.donmai.us'}/artists/${encodeURIComponent(id)}`;
  return null;
}

export function candidateProfile({ platform, accountUid }) {
  if (!/^[1-9]\d*$/.test(accountUid)) return null;
  return platform === 'P' ? `https://www.pixiv.net/users/${accountUid}` : booruArtistUrl(platform, accountUid);
}
