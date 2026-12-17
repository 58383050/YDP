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
      shared: groups.length > 0 || people.length > 1,
      get personId() { return people.length ? bound(people[0]) : null; },
      get collaborators() { return people.slice(1).map(bound).filter(id => id != null); },
      get groupIds() { return groups.map(bound).filter(id => id != null); },
    };
  }
  return credits;
}

// 仅有 YID/DID 时沿用原作品的标签类型和绑定记录，不制造 PID 或新作品。
export function createCoopProjection(repo) {
  let read;
  const owners = new Map();
  return (tags, releasedArtist, facts) => {
    if (!tags.source || !tags.tags.length) return facts;
    read ??= creditIndex(repo);
    const credits = read(tags, tags.source);
    if (!credits.first) return facts;
    if (!credits.shared) {
      if (!owners.has(releasedArtist)) owners.set(releasedArtist, repo.listAccounts(releasedArtist));
      const own = owners.get(releasedArtist).filter(row => row.platform === tags.source && row.status !== 'archived');
      if (own.some(row => (row.catalogTag || row.display_name) === credits.first)) return facts;
    }
    const { personId, groupIds, collaborators } = credits;
    if (personId == null) return facts;
    const participants = new Set([...(facts?.participants ?? []), ...groupIds, ...collaborators, releasedArtist]);
    participants.delete(personId);
    return { ...facts, mainArtistId:personId, participants:[...participants] };
  };
}
