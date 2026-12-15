const origins = Object.freeze({ G: 'https://gelbooru.com', R34: 'https://rule34.xxx' });
export const galleryBoorus = Object.freeze(Object.keys(origins));

export function galleryBooruOrigin(source) {
  return Object.hasOwn(origins, source) ? origins[source] : null;
}

export function galleryBooruSite(url) {
  if (url.pathname !== '/index.php' || url.searchParams.get('page') !== 'post') return null;
  return galleryBoorus.find(site => origins[site] === url.origin) ?? null;
}

export function galleryBooruUrl(source, tag) {
  const id = /^id:(\d+)$/.exec(tag)?.[1];
  const query = id ? `s=view&id=${id}` : `s=list&tags=${encodeURIComponent(tag)}`;
  return `${origins[source]}/index.php?page=post&${query}`;
}
