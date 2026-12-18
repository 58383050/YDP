import { sourceWorkOf } from '../source-url.js';

export function pixivBacklinkOf(record) {
  const work = sourceWorkOf(record.originUrl);
  return work?.source === 'P' && !work.lead ? work : null;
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
