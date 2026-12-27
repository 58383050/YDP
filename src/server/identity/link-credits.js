import { creditIndex } from './coop-credits.js';

// 署名顺位来自作品本身。社团标签证明社团身份，不证明任一个人的成员关系。
export async function presentCredits(repo, platform, credits, evidenceUrl, client, resolveNames) {
  const { tags, types } = credits;
  const circles = repo ? creditIndex(repo)(credits, platform).groups : tags.filter(tag => types[tag] === 'circle');
  const names = tags.filter(tag => types[tag] === 'artist' && !circles.includes(tag));
  if (!circles.length && names.length <= 1) return resolveNames({ platform, names, client, evidenceUrl });
  const people = [];
  const groups = [];
  const seen = new Set();
  for (const tag of [...names, ...circles]) {
    const circle = circles.includes(tag);
    // 明确标为 circle 的标签即站点目录检索键。artist 类型仍须核实该站记录的 UID。
    const lookup = types[tag] === 'artist'
      ? await resolveNames({ platform, names: [tag], client, evidenceUrl }) : null;
    const accountUid = lookup ? lookup.candidates[0]?.accountUid : tag;
    if (accountUid && seen.has(accountUid)) continue;
    if (accountUid) seen.add(accountUid);
    const evidence = [{ kind: circle ? 'circle_tag' : 'work_credit', tag, url: evidenceUrl }];
    if (accountUid) evidence.unshift({ kind: 'catalog_tag', tag });
    const row = { platform, accountUid, displayName: tag, homepageUrl: null, strength: 'weak', evidence };
    (circle ? groups : people).push(row);
  }
  const ordered = [...people.slice(0, 1), ...groups, ...people.slice(1)];
  return { outcome: 'ok', candidates: ordered.map((row, rank) => ({ ...row, rank })) };
}
