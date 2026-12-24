import { firstPartySources } from '../platform/firstparty.js';
import { sourceWorkOf } from '../platform/source-url.js';
import { clusterKey } from '../similarity/cluster.js';
import { buildDedupComponents, usablePlatformsOf } from '../similarity/dedup-sets.js';
import { isUsableSource } from './display-source.js';

// 同图选留独立于卡片展示来源。多站卡只比较可用来源，同档按画质与稳定页身份决胜。
const tiers = Object.freeze(['P', 'Y', 'D', firstPartySources, 'G', 'R34', 'S']);

function rank(card) {
  const available = card.sources.filter(isUsableSource);
  const tier = tiers.findIndex(site => available.some(({ source }) =>
    Array.isArray(site) ? site.includes(source) : source === site));
  return tier < 0 ? tiers.length : tier;
}

function pixelArea(card) {
  const match = /^(\d+)x(\d+)$/i.exec(card.resolution ?? '');
  return match ? Number(match[1]) * Number(match[2]) : 0;
}

function preferred(a, b) {
  const saved = Number(b.imageEvidence.saved) - Number(a.imageEvidence.saved);
  const order = saved
    || rank(a) - rank(b)
    || pixelArea(b) - pixelArea(a)
    || a.workId - b.workId
    || clusterKey(a).localeCompare(clusterKey(b));
  return order <= 0 ? a : b;
}

// 只有相似簇内才使用发布页证据。作品 URL 不标明具体图片时不能把多图帖合成一张。
function publicationPages(card) {
  const pages = [];
  for (const row of card.sources) {
    if (!isUsableSource(row)) continue;
    if (row.source === 'P' && card.pageKey) pages.push('P:' + row.sourcePid + ':' + card.pageKey);
    if (!row.originUrl) continue;
    const link = sourceWorkOf(row.originUrl);
    if (link?.source === 'P' && link.page && !link.lead) pages.push('P:' + link.sourcePid + ':' + link.page);
    if (link?.source === 'TWITTER') {
      const photo = link.photo ?? row.originUrl.trim().split(/[?#]/, 1)[0].match(/\/photo\/(\d+)\/?$/)?.[1];
      if (photo != null) pages.push('TWITTER:' + link.sourcePid + ':' + photo);
    }
  }
  return pages;
}

// 多来源页可能连接两个已有组，保留连通分量。按较小组并入较大组，避免长链反复全表扫描。
function components() {
  const byKey = new Map();
  function join(keys) {
    let group = new Set();
    for (const key of keys) {
      let other = byKey.get(key);
      if (other === group) continue;
      if (other && other.size > group.size) [group, other] = [other, group];
      for (const item of other ?? [key]) {
        group.add(item);
        byKey.set(item, group);
      }
    }
  }
  function connect(index, key, evidence) {
    for (const token of evidence) {
      if (index.has(token)) join([index.get(token), key]);
      else index.set(token, key);
    }
  }
  return { join, connect, groups: () => new Set(byKey.values()) };
}

function contentKeys(card) {
  return (card.imageEvidence?.keys ?? []).filter(Boolean).map(value => `md5:${value.toLowerCase()}`);
}

export function localDuplicateGroups(cards) {
  const duplicates = components();
  const first = new Map();
  for (const card of cards) {
    if (card.present !== 1 || card.owned !== 1) continue;
    duplicates.connect(first, card, contentKeys(card).map(key => `${card.artistId}:${key}`));
  }
  return Array.from(duplicates.groups(), group => ({
    id: `local-${clusterKey(group.values().next().value)}`, members: [...group],
  }));
}

function mergeGroupSources(winner, groupCards) {
  if (groupCards.length <= 1) return winner.sources;
  const merged = [...winner.sources];
  const seen = new Set(merged.map((row) => `${row.source}|${row.sourcePid}`));
  for (const member of groupCards) {
    if (member === winner) continue;
    for (const row of member.sources) {
      const id = `${row.source}|${row.sourcePid}`;
      if (seen.has(id)) continue;
      seen.add(id);
      merged.push(row);
    }
  }
  return merged;
}

function representativesOf(byPage, clusters, dedupLinks) {
  const keys = [];
  for (const [key, card] of byPage) {
    if (!card.localOriginal) keys.push(key);
  }
  const clusterTokens = new Map();
  for (let i = 0; i < clusters.length; i += 1) {
    for (const member of clusters[i].members) {
      const key = clusterKey(member);
      const card = byPage.get(key);
      if (!card || card.localOriginal) continue;
      const pages = publicationPages(card);
      if (!pages.length) continue;
      let list = clusterTokens.get(key);
      if (!list) {
        list = [];
        clusterTokens.set(key, list);
      }
      for (const page of pages) list.push(`pub:${i}:${page}`);
    }
  }
  const { groups } = buildDedupComponents({
    keys,
    platformsOf: (key) => usablePlatformsOf(byPage.get(key).sources),
    links: dedupLinks,
    exactTokensOf: (key) => [...contentKeys(byPage.get(key)), ...(clusterTokens.get(key) ?? [])],
  });
  const representative = new Map();
  const mergedSources = new Map();
  for (const group of groups()) {
    if (group.size < 2) continue;
    const groupCards = [...group].map(key => byPage.get(key));
    const winner = groupCards.reduce(preferred);
    const winnerKey = clusterKey(winner);
    for (const key of group) representative.set(key, winnerKey);
    mergedSources.set(winnerKey, mergeGroupSources(winner, groupCards));
  }
  return { representative, mergedSources };
}

export function projectPublications(cards, clusters, dedupLinks = []) {
  const byPage = new Map(cards.map(card => [clusterKey(card), card]));
  const { representative, mergedSources } = representativesOf(byPage, clusters, dedupLinks);
  // 被隐藏页的相似关系随代表页保留；两个簇若因此重叠，只排放一次。
  const visual = components();
  const memberByKey = new Map();
  for (const cluster of clusters) {
    const keys = [];
    for (const member of cluster.members) {
      const original = clusterKey(member);
      const key = representative.get(original) ?? original;
      const card = byPage.get(key);
      if (!card) continue;
      keys.push(key);
      if (!memberByKey.has(key) || original === key) {
        memberByKey.set(key, { id: cluster.id, workId: card.workId, pageKey: card.pageKey,
          qualifiedNew: original === key ? member.qualifiedNew : 0 });
      }
    }
    if (keys.length > 1) visual.join(keys);
  }
  const projected = [];
  const badges = new Map();
  for (const group of visual.groups()) {
    if (group.size < 2) continue;
    const members = [...group].map(key => memberByKey.get(key));
    const id = members[0].id;
    projected.push({ id, members, includesOriginal: [...group].some(key => byPage.get(key).localOriginal) });
    for (const key of group) badges.set(key, { clusterId: id, clusterSize: members.length });
  }
  const visible = [];
  for (const [key, { imageEvidence, ...card }] of byPage) {
    if (card.localOriginal && !badges.has(key)) continue;
    if (representative.has(key) && representative.get(key) !== key) continue;
    const sources = mergedSources.get(key) ?? card.sources;
    visible.push({ ...card, sources, ...(badges.get(key) ?? { clusterId: null, clusterSize: null }) });
  }
  return { visible, clusters: projected };
}
