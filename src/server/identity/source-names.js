import { baseOrder } from '../platform/priority.js';
import { firstPartySources } from '../platform/firstparty.js';

export function nameKeys(order) {
  return [...new Set(['ywiki', 'y', ...order.map(source => source.toLowerCase())])];
}

export const defaultArtistSources = Object.freeze([...baseOrder('name'), ...firstPartySources]);

export function createSourceNames({ one, all, run, nameSourceOrder, ensureName, getName }) {
  // 来源名 id 映射，键统一小写；存量大小写共存时取小写键（现行写法的键）。读写两侧同经此处。
  function sourceNameIds(artistId) {
    return normalizedIds(JSON.parse(one('SELECT source_names FROM artist WHERE id = ?', artistId).source_names));
  }

  function normalizedIds(stored) {
    const ids = {};
    for (const [key, id] of Object.entries(stored)) {
      const lower = key.toLowerCase();
      if (key === lower || !Object.hasOwn(stored, lower)) ids[lower] = id;
    }
    return ids;
  }

  function resolveNames(ids, lookup) {
    const out = { ywiki: null, y: null, d: null, p: null };
    for (const [key, id] of Object.entries(ids)) {
      const row = lookup(id);
      if (row && !row.is_falsified) out[key] = row.name;
    }
    return out;
  }

  return {
    readArtistNames() {
      const artists = all('SELECT id, source_names FROM artist ORDER BY id');
      const names = all('SELECT id, artist_id, name, kind, is_falsified FROM artist_name ORDER BY id');
      const byId = new Map(names.map(row => [row.id, row]));
      const byArtist = Map.groupBy(names, row => row.artist_id);
      const sources = new Map(artists.map(row => [row.id, normalizedIds(JSON.parse(row.source_names))]));
      const listNames = id => byArtist.get(id) ?? [];
      const order = nameSourceOrder();
      return {
        listNames,
        currentName: id => listNames(id).find(row => row.kind === 'current')?.name ?? null,
        currentSourceNames: id => resolveNames(sources.get(id), key => byId.get(key)),
        nameSourceOrder: () => order,
      };
    },
    // 来源名键一律小写（绑定入口提交的平台值是大写）；别名行的 source 出处保持原值。
    // [选择] U2：apply 路径 REPLACE 全部键，快照缺席的键即清空为「该来源当前名为空」。
    setSourceNames(artistId, snapshot) {
      const next = {};
      for (const [key, name] of Object.entries(snapshot)) {
        next[key.toLowerCase()] = ensureName(artistId, name, key);
      }
      run('UPDATE artist SET source_names = ? WHERE id = ?', JSON.stringify(next), artistId);
    },
    // rename / writeBinding 共用：单键 MERGE，只覆盖该来源，其余键保持不变。
    setSourceName(artistId, source, name) {
      const current = sourceNameIds(artistId);
      if (name == null) delete current[source.toLowerCase()];
      else current[source.toLowerCase()] = ensureName(artistId, name, source);
      run('UPDATE artist SET source_names = ? WHERE id = ?', JSON.stringify(current), artistId);
    },
    // [选择] U2：唯一权威读取；排除证伪行、不排除 former；缺失/证伪为 null。
    currentSourceNames(artistId) {
      return resolveNames(sourceNameIds(artistId), getName);
    },
  };
}
