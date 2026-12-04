// 双份兼容管理数据备份的只读差异比较（seq 50/68：不改主库、不写文件、不比原图；
// 兼容旧版快照经临时只读副本迁移到当前 schema 后再投影比较）。
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { latestSchemaVersion } from '../db.js';
import { checkBackup, withUpgradedBackupCopy } from './check.js';

function loadSnapshot(file, schemaVersion, fsOps) {
  if (schemaVersion < latestSchemaVersion()) {
    return withUpgradedBackupCopy(file, fsOps, projectSnapshot);
  }
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return projectSnapshot(db);
  } finally {
    db.close();
  }
}

function indexAttributions(rows) {
  const bySource = new Map();
  for (const attribution of rows) {
    const keys = [`P:${attribution.pid}`];
    if (attribution.yid != null) keys.push(`Y:${attribution.yid}`);
    for (const key of keys) {
      if (!bySource.has(key)) bySource.set(key, []);
      bySource.get(key).push(attribution);
    }
  }
  return bySource;
}

function projectSnapshot(db) {
  const all = (sql) => db.prepare(sql).all();

  const accounts = all('SELECT artist_id, platform, account_uid, display_name, status, binding_origin FROM account ORDER BY platform, account_uid');
  const names = all('SELECT artist_id, name, kind FROM artist_name ORDER BY artist_id, kind, name');
  const selections = new Set(all('SELECT artist_id FROM artist_selection').map((r) => r.artist_id));
  const scopes = new Set(all('SELECT artist_id FROM artist_fetch_scope').map((r) => r.artist_id));
  const rawArtists = all('SELECT id, status FROM artist ORDER BY id');

  const accountsByArtist = new Map();
  for (const a of accounts) {
    if (!accountsByArtist.has(a.artist_id)) accountsByArtist.set(a.artist_id, []);
    accountsByArtist.get(a.artist_id).push(`${a.platform}:${a.account_uid}`);
  }
  const namesByArtist = new Map();
  const currentNameByArtist = new Map();
  for (const n of names) {
    if (!namesByArtist.has(n.artist_id)) namesByArtist.set(n.artist_id, []);
    namesByArtist.get(n.artist_id).push(`${n.kind}:${n.name}`);
    if (n.kind === 'current') currentNameByArtist.set(n.artist_id, n.name);
  }

  const artistKeyOf = new Map();
  const artists = new Map();
  for (const art of rawArtists) {
    const acctKeys = (accountsByArtist.get(art.id) ?? []).sort();
    const curName = currentNameByArtist.get(art.id);
    const key = acctKeys[0] ?? (curName ? `name:${curName}` : `id:${art.id}`);
    artistKeyOf.set(art.id, key);
    artists.set(key, {
      label: curName ?? key,
      sig: JSON.stringify({
        status: art.status,
        names: (namesByArtist.get(art.id) ?? []).sort(),
        selected: selections.has(art.id),
        inScope: scopes.has(art.id),
      }),
    });
  }

  const sourceLinks = new Map();
  for (const a of accounts) {
    const key = `${a.platform}:${a.account_uid}`;
    sourceLinks.set(key, {
      label: `${a.platform}:${a.account_uid}`,
      sig: JSON.stringify({
        artistKey: artistKeyOf.get(a.artist_id) ?? `id:${a.artist_id}`,
        status: a.status,
        displayName: a.display_name,
        origin: a.binding_origin,
      }),
    });
  }

  const workSources = all('SELECT work_id, source, source_pid, status, posted_at FROM work_source ORDER BY source, source_pid');
  const sourcesByWork = new Map();
  for (const ws of workSources) {
    if (!sourcesByWork.has(ws.work_id)) sourcesByWork.set(ws.work_id, []);
    sourcesByWork.get(ws.work_id).push(ws);
  }
  const workKeyOf = new Map();
  const metas = new Map(all('SELECT work_id, tags_json, meta_source FROM work_meta').map((m) => [m.work_id, m]));
  const attrs = indexAttributions(all(
    'SELECT pid, yid, main_artist_id, archive_society_id, p_link_state FROM work_attribution ORDER BY pid',
  ));
  const crawlWorks = new Map();
  for (const cw of all('SELECT work_id, release_state, settlement FROM crawl_work')) {
    if (!crawlWorks.has(cw.work_id)) crawlWorks.set(cw.work_id, []);
    crawlWorks.get(cw.work_id).push(`${cw.release_state}:${cw.settlement}`);
  }

  const works = new Map();
  for (const w of all('SELECT id FROM work ORDER BY id')) {
    const wsList = sourcesByWork.get(w.id) ?? [];
    const firstKey = wsList[0] ? `${wsList[0].source}:${wsList[0].source_pid}` : `work:${w.id}`;
    workKeyOf.set(w.id, firstKey);
    const meta = metas.get(w.id);
    const linkedAttrs = new Set(wsList.flatMap((s) => attrs.get(`${s.source}:${s.source_pid}`) ?? []));
    const matchedAttrs = [...linkedAttrs].sort((a, b) => a.pid - b.pid).map((a) => ({
      pid: a.pid,
      mainArtist: a.main_artist_id == null ? null : (artistKeyOf.get(a.main_artist_id) ?? a.main_artist_id),
      archiveSocietyId: a.archive_society_id ?? null,
      pLinkState: a.p_link_state,
    }));
    works.set(firstKey, {
      label: firstKey,
      sig: JSON.stringify({
        sources: wsList.map((s) => `${s.source}:${s.source_pid}:${s.status}:${s.posted_at ?? ''}`),
        meta: meta ? `${meta.meta_source}:${meta.tags_json}` : null,
        attrs: matchedAttrs,
        released: (crawlWorks.get(w.id) ?? []).sort(),
      }),
    });
  }

  const dpy = new Map();
  for (const d of all('SELECT artist_id, platform, boundary_work_id FROM dpy_marker')) {
    const aKey = artistKeyOf.get(d.artist_id) ?? `id:${d.artist_id}`;
    const key = `${aKey}|${d.platform}`;
    const bKey = workKeyOf.get(d.boundary_work_id) ?? `work:${d.boundary_work_id}`;
    dpy.set(key, { label: `${aKey} (${d.platform})`, sig: bKey });
  }

  const files = new Map();
  for (const f of all('SELECT artist_id, rel_path, present, owned, content_key FROM local_file')) {
    const aKey = artistKeyOf.get(f.artist_id) ?? `id:${f.artist_id}`;
    const key = `${aKey}|${f.rel_path}`;
    files.set(key, {
      label: f.rel_path,
      sig: JSON.stringify({ present: f.present, owned: f.owned, contentKey: f.content_key ?? null }),
    });
  }

  return { artists, sourceLinks, dpy, works, files };
}

function diffEntityMap(leftMap, rightMap) {
  let added = 0;
  let removed = 0;
  let changed = 0;
  const items = [];
  for (const [k, r] of rightMap.entries()) {
    const l = leftMap.get(k);
    if (!l) {
      added += 1;
      items.push({ key: k, change: 'added', label: r.label });
    } else if (l.sig !== r.sig) {
      changed += 1;
      items.push({ key: k, change: 'changed', label: r.label });
    }
  }
  for (const [k, l] of leftMap.entries()) {
    if (!rightMap.has(k)) {
      removed += 1;
      items.push({ key: k, change: 'removed', label: l.label });
    }
  }
  return { counts: { added, removed, changed }, items: items.slice(0, 100) };
}

export function diffBackups({ left, right, fsOps = fs }) {
  const leftCheck = checkBackup({ file: left, fsOps });
  const rightCheck = checkBackup({ file: right, fsOps });
  if (!leftCheck.ok || !rightCheck.ok) {
    return {
      compatible: false,
      reason: 'backup_incompatible',
      summary: null,
      details: null,
    };
  }

  const lSnap = loadSnapshot(left, leftCheck.schemaVersion, fsOps);
  const rSnap = loadSnapshot(right, rightCheck.schemaVersion, fsOps);

  const artists = diffEntityMap(lSnap.artists, rSnap.artists);
  const sourceLinks = diffEntityMap(lSnap.sourceLinks, rSnap.sourceLinks);
  const dpy = diffEntityMap(lSnap.dpy, rSnap.dpy);
  const works = diffEntityMap(lSnap.works, rSnap.works);
  const files = diffEntityMap(lSnap.files, rSnap.files);

  return {
    compatible: true,
    reason: null,
    summary: {
      artists: artists.counts,
      sourceLinks: sourceLinks.counts,
      dpy: dpy.counts,
      works: works.counts,
      files: files.counts,
    },
    details: {
      artists: artists.items,
      sourceLinks: sourceLinks.items,
      dpy: dpy.items,
      works: works.items,
      files: files.items,
    },
  };
}
