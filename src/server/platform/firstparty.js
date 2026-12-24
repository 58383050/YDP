const sites = Object.freeze({
  TWITTER: ['x.com', '/$', '/i/status/#', '/media', /^\w{1,15}$/],
  BLUESKY: ['bsky.app', '/profile/$', '/profile/$/post/#', '/media', /^(?:[\w-]+(?:\.[\w-]+)+|did:(?:plc|web):[\w.-]+)$/],
  SKEB: ['skeb.jp', '/@$', '/@$/works/#', '/works', /^[\w-]+$/],
  MISSKEY: ['misskey.io', '/@$', '/notes/#', '/notes', /^[\w-]+$/],
  PAWOO: ['pawoo.net', '/@$', '/statuses/#', '', /^\w+$/],
  ARTSTATION: ['www.artstation.com', '/$', '/artwork/#', '', /^[\w-]+$/],
  DEVIANTART: ['www.deviantart.com', '/$', '/deviation/#', '/gallery/all', /^[\w-]+$/],
  TUMBLR: ['$.tumblr.com', '/', '/post/#', '', /^[\w-]+$/],
  NEWGROUNDS: ['$.newgrounds.com', '/', 'www.newgrounds.com/art/view/$/#', 'art', /^[\w-]+$/],
  BILIBILI: ['space.bilibili.com', '/$', 'www.bilibili.com/opus/#', '/dynamic', /^\d+$/],
  WEIBO: ['weibo.com', '/u/$', '/status/#', '?tabtype=feed', /^\d+$/],
  LOFTER: ['$.lofter.com', '/', '/post/#', '', /^[\w-]+$/],
});

export const firstPartySources = Object.freeze(Object.keys(sites));

export function firstPartyOrigin(source) {
  if (!Object.hasOwn(sites, source)) return null;
  return 'https://' + sites[source][0].replace('$', 'www');
}

export function artistUrl(source, uid, catalog = false) {
  const [host, home, , suffix, valid] = sites[source];
  if (!uid || !valid.test(uid) || uid === 'www') return null;
  if (source === 'TWITTER' && /^(?:login|search|settings|explore|home|notifications|messages|i|intent|share|logout|danboorubot)$/i.test(uid)) return null;
  return 'https://' + (host + home).replace('$', uid) + (catalog ? suffix : '');
}

export function firstPartyWork(source, uid, id) {
  const [host, , path] = sites[source];
  const template = path.startsWith('/') ? host + path : path;
  const scoped = template.includes('$');
  if (!/^[\w-]+$/.test(id) || (scoped && !artistUrl(source, uid))) return null;
  return { source, workId: scoped ? `${uid}~${id}` : String(id),
    url: 'https://' + template.replace('$', uid).replace('#', id) };
}

export function firstPartyLink(url) {
  if (!['http:', 'https:'].includes(url.protocol) || url.port || url.username || url.password) return null;
  const host = url.hostname.replace(/^www\./, '');
  const path = url.pathname.replace(/\/$/, '');
  const profile = (source, account) => {
    const uid = account.toLowerCase();
    return artistUrl(source, uid) ? { platform: source, stableUid: uid } : null;
  };
  const work = (source, id, uid) => firstPartyWork(source, uid?.toLowerCase(), id);
  let match;
  if (['x.com', 'twitter.com', 'mobile.twitter.com', 'mobile.x.com'].includes(host)) {
    if ((match = /^\/(?:\w+|i\/web)\/status(?:es)?\/(\d+)(?:\/photo\/(\d+))?$/.exec(path))) {
      const item = work('TWITTER', match[1]);
      return item && match[2] ? { ...item, photo: Number(match[2]) } : item;
    }
    if ((match = /^\/(\w+)(?:\/media)?$/.exec(path))) return profile('TWITTER', match[1]);
  }
  if (host === 'bsky.app' && (match = /^\/profile\/([^/]+)(?:\/media|\/post\/([\w-]+))?$/.exec(path))) {
    return match[2] ? work('BLUESKY', match[2], match[1]) : profile('BLUESKY', match[1]);
  }
  if (host === 'skeb.jp' && (match = /^\/@([\w-]+)(?:\/works(?:\/(\d+))?)?$/.exec(path))) {
    return match[2] ? work('SKEB', match[2], match[1]) : profile('SKEB', match[1]);
  }
  if (host === 'misskey.io') {
    if ((match = /^\/notes\/(\w+)$/.exec(path))) return work('MISSKEY', match[1]);
    if ((match = /^\/@([\w-]+)(?:\/notes)?$/.exec(path))) return profile('MISSKEY', match[1]);
  }
  if (host === 'pawoo.net') {
    if ((match = /^\/(?:@\w+|(?:users\/\w+\/)?statuses)\/(\d+)$/.exec(path))) return work('PAWOO', match[1]);
    if ((match = /^\/(?:@|users\/)(\w+)(?:\/media)?$/.exec(path))) return profile('PAWOO', match[1]);
  }
  if (host === 'artstation.com' || /^[\w-]+\.artstation\.com$/.test(host)) {
    if ((match = /^\/(?:artwork|projects)\/([\w-]+)$/.exec(path))) return work('ARTSTATION', match[1]);
    if (host === 'artstation.com' && /^\/[\w-]+$/.test(path) && !/^\/(?:artwork|projects|marketplace|search|jobs|learning)$/.test(path)) return profile('ARTSTATION', path.slice(1));
    if (!path && host !== 'artstation.com') return profile('ARTSTATION', host.split('.')[0]);
  }
  if (host === 'deviantart.com' || /^[\w-]+\.deviantart\.com$/.test(host)) {
    if ((match = /^\/(?:deviation\/|(?:[\w-]+\/)?art\/[^/]+-)(\d+)$/.exec(path))) return work('DEVIANTART', match[1]);
    const page = host === 'deviantart.com' ? path : '/' + host.split('.')[0] + path;
    if ((match = /^\/([\w-]+)(?:\/gallery(?:\/all)?)?$/.exec(page)) && !['watch','search','deviation','tag'].includes(match[1])) return profile('DEVIANTART', match[1]);
  }
  if (host === 'tumblr.com' || /^[\w-]+\.tumblr\.com$/.test(host)) {
    const page = host === 'tumblr.com' ? path : '/' + host.split('.')[0] + path;
    if ((match = /^\/([\w-]+)(?:\/(?:post\/)?(\d+)(?:\/[^/]+)?)?$/.exec(page)) && !['dashboard','login','search','explore'].includes(match[1])) {
      return match[2] ? work('TUMBLR', match[2], match[1]) : profile('TUMBLR', match[1]);
    }
  }
  if (host === 'newgrounds.com' && (match = /^\/art\/view\/([\w-]+)\/([\w-]+)$/.exec(path))) return work('NEWGROUNDS', match[2], match[1]);
  if (/^[\w-]+\.newgrounds\.com$/.test(host) && (!path || path === '/art')) return profile('NEWGROUNDS', host.split('.')[0]);
  if (host === 'space.bilibili.com' && (match = /^\/(\d+)(?:\/dynamic|\/upload\/opus)?$/.exec(path))) return profile('BILIBILI', match[1]);
  if ((match = /^(?:t\.bilibili\.com|(?:m\.)?bilibili\.com\/(?:opus|dynamic))\/(\d+)$/.exec(host + path))) return work('BILIBILI', match[1]);
  if (['weibo.com', 'm.weibo.cn'].includes(host)) {
    if ((match = /^\/(?:status|detail|\d+)\/(\w+)$/.exec(path))) return work('WEIBO', match[1]);
    if ((match = /^\/(?:u\/)?(\d+)$/.exec(path))) return profile('WEIBO', match[1]);
  }
  if (host === 'lofter.com' && (match = /^\/front\/blog\/home-page\/([\w-]+)$/.exec(path))) return profile('LOFTER', match[1]);
  if (/^[\w-]+\.lofter\.com$/.test(host)) {
    const uid = host.split('.')[0];
    if (!path) return profile('LOFTER', uid);
    if ((match = /^\/post\/([a-f\d]+_[a-f\d]+)$/i.exec(path))) return work('LOFTER', match[1].toLowerCase(), uid);
  }
  return null;
}
