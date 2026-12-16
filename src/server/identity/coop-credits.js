// 只解析来源署名与本地账号的对应关系，不建成员关系，不合并账号。
export function creditIndex(repo) {
  const circles = new Set(['niliuchahui', 'niliu_chahui',
    ...repo.listSocieties({ status:'confirmed' }).map(s => s.name)]);
  let accounts;
  function lookup() {
    const index = new Map();
    for (const account of repo.listAllAccounts()) {
      if (account.status === 'archived') continue;
      const tag = account.catalogTag || account.display_name;
      if (!tag) continue;
      const key = account.platform + ':' + tag;
      const previous = index.get(key);
      index.set(key, previous === undefined || previous === account.artist_id ? account.artist_id : null);
    }
    return index;
  }

  function credits({ tags, types }, source) {
    const people = tags.filter(tag => types[tag] === 'artist' && !circles.has(tag));
    const groups = tags.filter(tag => types[tag] === 'circle' || (types[tag] === 'artist' && circles.has(tag)));
    const bound = tag => (accounts ??= lookup()).get(source + ':' + tag);
    return {
      first: people[0],
      // 个人署名有歧义时，不能靠顺序决定合作作品的文件归属。
      solo: groups.length && people.length === 1 ? people[0] : null,
      personId: groups.length && people.length === 1 ? bound(people[0]) : null,
      groupIds: groups.map(bound).filter(id => id != null),
    };
  }
  return credits;
}

// 仅有 YID/DID 时沿用原作品的标签类型和绑定记录，不制造 PID 或新作品。
export function createCoopProjection(repo) {
  let read;
  return (tags, releasedArtist, facts) => {
    if (!tags.source || tags.tags.length < 2) return facts;
    read ??= creditIndex(repo);
    const { personId, groupIds } = read(tags, tags.source);
    if (personId == null || !groupIds.length
      || (personId !== releasedArtist && !groupIds.includes(releasedArtist))
      || (facts && facts.mainArtistId !== personId)) return facts;
    return { ...facts, mainArtistId:personId, participants:[...new Set([...(facts?.participants ?? []), ...groupIds])] };
  };
}
