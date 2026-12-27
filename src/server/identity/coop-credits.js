import { createRequire } from 'node:module';
const native = createRequire(import.meta.url)('../native/projection.node');
// 只解析来源署名与本地账号的对应关系，不建成员关系，不合并账号。
export function creditIndex(repo) {
  const circles = new Set(repo.listSocieties({ status:'confirmed' }).map(s => s.name));
  const classified = repo.classifiedSources();
  let accounts;
  function lookup() {
    return native.bindings(repo.listAllAccounts(), new Map(), null);
  }

  const localGroups = new Map();
  const isCircle = tag => circles.has(tag);
  function credits({ tags, types }, source) {
    const people = [];
    const groups = [];
    if (classified.has(source)) {
      for (const tag of tags) {
        if (types[tag] === 'circle' || isCircle(tag)) groups.push(tag);
        else if (types[tag] === 'artist') people.push(tag);
      }
    }
    const account = tag => (accounts ??= lookup()).get(source + ':' + tag);
    const bound = tag => {
      const row = account(tag);
      if (row !== undefined) return row?.artist_id;
      if (!groups.includes(tag)) return;
      if (!localGroups.has(tag)) {
        const local = repo.localArtistsNamed([tag]).get(tag);
        localGroups.set(tag, local && (local.length === 1 ? local[0].artist_id : null));
      }
      return localGroups.get(tag);
    };
    const first = people[0] ?? groups[0];
    return {
      first,
      circleOnly: !people.length && groups.length > 0,
      groups,
      shared: groups.length > 0 || people.length > 1,
      get person() { return first && account(first); },
      get personId() { return first && (this.person === null ? null : bound(first)); },
      get collaborators() { return people.slice(1).map(bound).filter(id => id != null); },
      get groupIds() { return groups.map(bound).filter(id => id != null); },
    };
  }
  return Object.assign(credits, { isCircle });
}

// @state-holder 同一连接的归属索引。事务私有投影不能泄漏到回滚后的请求。
export function cooperationReader(db, repo) {
  const version = db.prepare('SELECT total_changes() AS local, data_version AS remote FROM pragma_data_version');
  let last;
  return () => {
    if (db.isTransaction) return createCoopProjection(repo);
    const { local, remote } = version.get();
    if (last?.local !== local || last.remote !== remote) {
      last = { local, remote, project: createCoopProjection(repo) };
    }
    return last.project;
  };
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
    if (!credits.shared && (!facts?.mainArtistId || facts.mainArtistId === releasedArtist)) {
      if (!owners.has(releasedArtist)) owners.set(releasedArtist, repo.listAccounts(releasedArtist));
      if (owners.get(releasedArtist).some(row => row.platform === tags.source && row.status !== 'archived'
        && (row.catalogTag || row.display_name) === credits.first)) return facts;
    }
    const { personId, groupIds, collaborators } = credits;
    if (personId == null) return facts;
    const participants = native.participants(facts?.participants ?? [], groupIds, collaborators, releasedArtist, personId);
    return { ...facts, mainArtistId:personId, participants };
  };
}
