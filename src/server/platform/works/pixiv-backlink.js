import { sourceWorkOf } from '../source-url.js';
import { firstPartySources } from '../firstparty.js';

const FIRST_PARTY_SET = new Set(firstPartySources);

export function pixivBacklinkOf(record) {
  const work = sourceWorkOf(record.originUrl);
  return work?.source === 'P' && !work.lead ? work : null;
}

export function firstPartyBacklinkOf(record) {
  const work = sourceWorkOf(record.originUrl);
  if (!work || work.lead || !FIRST_PARTY_SET.has(work.source)) return null;
  if (record.source && record.source === work.source) return null;
  const photo = work.photo ?? null;
  return {
    source: work.source,
    sourcePid: work.sourcePid,
    exactPid: photo != null ? `${work.sourcePid}!${photo}` : null,
    postKey: `${work.source}:${work.sourcePid}`,
    exactKey: photo != null ? `${work.source}:${work.sourcePid}!${photo}` : null,
  };
}

export async function danbooruByPixiv(client, pid, egress) {
  const found = await client.fetchPosts({ tags: `pixiv:${pid}`, limit: 100, fullCatalog: true, egress });
  if (!found.ok) return found;
  const hits = new Map();
  for (const post of found.works) {
    if (pixivBacklinkOf(post)?.sourcePid === pid) hits.set(post.sourcePid, post);
  }
  return { ...found, works: [...hits.values()] };
}
