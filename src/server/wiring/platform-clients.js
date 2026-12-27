import { galleryGet } from '../platform/http-get.js';
import { createPixivClient } from '../platform/adapters/pixiv.js';
import { createMoebooruClient } from '../platform/adapters/yandere.js';
import { createDanbooruClient } from '../platform/adapters/danbooru.js';
import { createGalleryBooruClient } from '../platform/adapters/gallery-booru.js';
import { galleryBooruOrigin } from '../../shared/gallery-booru.js';
import { createPriorityResolver } from '../platform/priority.js';

import { createGalleryCatalog } from '../platform/gallery-catalog.js';
import { extractGallery } from '../platform/gallery-process.js';
import { firstPartyOrigin } from '../platform/firstparty.js';
import { artistSites } from '../platform/artist-sites.js';
import { loadLocalCredentialKey } from '../credential-key.js';
import { createAccountRepository } from '../platform/accounts/repository.js';
import { createGalleryAccounts } from '../platform/accounts/gallery-accounts.js';

export function createPlatformAccess(db, config, portCredentials, sourceOf, runSite) {
  const credentialKey = config.credentialKey ?? loadLocalCredentialKey(config.dataDir);
  createPriorityResolver(db).registerGalleryBoorus();
  const galleryAccounts = createGalleryAccounts(db, credentialKey);
  const platformClient = createPlatformClientFactory(db, extractGallery, galleryAccounts, { portCredentials, runSite });
  return { credentialKey, galleryAccounts, platformClient, platformRepo: createAccountRepository(db, sourceOf) };
}

export function createPlatformClientFactory(db, extract = extractGallery, galleryAccounts, { portCredentials, request, runSite } = {}) {
  const clients = new Map();
  const statement = db.prepare('SELECT target_domain FROM source_adapter WHERE source = ?');
  const stateStatement = db.prepare('SELECT state, target_domain FROM source_adapter WHERE source = ?');
  function originOf(source) {
    return galleryBooruOrigin(source) ?? firstPartyOrigin(source) ?? statement.get(source)?.target_domain ?? null;
  }
  function isActive(source) {
    return stateStatement.get(source)?.state === 'active';
  }
  function clientFor(source) {
    const origin = originOf(source);
    const state = stateStatement.get(source)?.state ?? null;
    // 客户端按「来源 + 目标域 + 状态」缓存：未验收时返回 null 不写缓存，
    // 验收通过后同一来源立即能构造；目标域变更也不会复用旧客户端。
    const key = `${source}|${origin ?? ''}|${state ?? ''}`;
    if (clients.has(key)) return clients.get(key);
    const supported = ['https://yande.re', 'https://danbooru.donmai.us', 'https://www.pixiv.net',
      'https://www.sakugabooru.com', 'https://sakugabooru.com'];
    const firstParty = firstPartyOrigin(source);
    const catalog = galleryBooruOrigin(source) || firstParty || supported.includes(origin)
      ? createGalleryCatalog(extract, source, origin, galleryAccounts, portCredentials) : null;
    const routed = (egress, perform) => !egress && runSite && source !== 'P'
      ? runSite(source, perform) : perform(egress);
    const gallery = catalog && ((tags, egress, sample) => routed(egress, route => catalog(tags, route, sample)));
    const get = (url, options) => routed(options.egress, egress => (request ?? galleryGet)(url, { ...options, egress }));
    let client = null;
    if (firstParty) {
      client = { origin, fetchPosts: ({ tags, egress }) => state === null || state === 'active'
        ? gallery(tags, egress) : Promise.resolve({ ok: false, outcome: 'unavailable' }) };
    } else if (source === 'P') client = createPixivClient({ origin: origin ?? undefined, gallery, request });
    else if (source === 'D') client = createDanbooruClient({ origin: origin ?? undefined, gallery, request: get });
    else if (galleryBooruOrigin(source) && state === 'active') {
      client = createGalleryBooruClient(origin, gallery);
    }
    else if (source === 'Y') client = createMoebooruClient({ origin, gallery, request: get });
    else if (state === 'active' && origin) {
      // seq 88：自定义 Booru 实例验收通过后 active，才按登记的实例 origin 建客户端；
      // 未验收/已关闭/未登记来源不构造，避免把候选站点当成已支持。
      client = createMoebooruClient({ origin, gallery, request: get });
    }
    if (client != null) clients.set(key, client);
    return client;
  }
  clientFor.runSite = runSite;
  clientFor.originOf = originOf;
  clientFor.profileOrigins = () => {
    const origins = new Map(['Y', 'D'].map(site => [site, originOf(site)]));
    const adapters = db.prepare('SELECT source,state,target_domain FROM source_adapter').all();
    if (origins.get('Y') === 'https://yande.re') {
      if (!adapters.some(row => row.source === 'S' || /^https:\/\/(www\.)?sakugabooru\.com$/.test(row.target_domain))) {
        origins.set('S', 'https://www.sakugabooru.com');
      }
    }
    for (const { source, state } of adapters) {
      if (galleryBooruOrigin(source) && !galleryAccounts?.list().some(row => row.platform === source && row.enabled)) continue;
      if (state === 'active' && source !== 'P' && !firstPartyOrigin(source)) origins.set(source, originOf(source));
    }
    return origins;
  };
  clientFor.moeSourceOf = origin => {
    const matches = db.prepare("SELECT source FROM source_adapter WHERE state = 'active' AND target_domain = ?")
      .all(origin).filter(({source}) => !['P','D','Y'].includes(source) && !firstPartyOrigin(source) && !galleryBooruOrigin(source) && originOf(source) === origin);
    return matches.length === 1 ? matches[0].source : null;
  };
  clientFor.isActive = isActive;
  return clientFor;
}

// seq 60 (2)：已关闭的未来新图源不再进入后续来源发现/抓取枚举；基础 P/Y/D 不提供关闭入口。
export function activeAccountsOf(repo, isActive) {
  return artistId => {
    const accounts = repo.listAccounts(artistId).filter(account => isActive(account.platform));
    const order = artistSites(accounts.map(account => account.platform));
    return accounts.sort((left, right) => order.indexOf(left.platform) - order.indexOf(right.platform));
  };
}
