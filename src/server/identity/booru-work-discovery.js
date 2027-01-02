// 问题：G（Gelbooru）和 R34（Rule34）无独立画师主页/资料接口，原建表仅按本地画师名拉取 range:'1' 单条帖子
// 且丢弃 Pixiv/一手作品 source 链接，导致大量画师漏绑；
// 本模块仅针对无画师主页的标签型二手站（galleryBoorus: G / R34），分两阶段按“本地库一手站点 2 张独立作品”强证据绑定：
// 1）先按画师名拉取全部页（fullCatalog: true），用帖子 source 作品链与 MD5 直撞本地库一手作品；
// 2）未绑定的剩余画师再拿其本地库全部带 32 位 MD5 的一手作品逐张查 md5:<hash>，凑齐 2 张指向同一唯一 artist 标签即自动绑定。
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { galleryBoorus, galleryBooruUrl } from '../../shared/gallery-booru.js';
import { enqueueWrite } from '../db.js';
import { selectedFirst } from '../platform/artist-priority.js';
import { firstPartyOrigin } from '../platform/firstparty.js';
import { pixivBacklinkOf, firstPartyBacklinkOf } from '../platform/works/pixiv-backlink.js';
import { autoAssociate, LOCAL_WORK_EVIDENCE } from './binding.js';

const MD5_RE = /^[0-9a-f]{32}$/;
const normalizeTag = (name) => String(name ?? '').normalize('NFKC').trim().toLowerCase().replace(/ +/g, '_');

function isFirstPartySource(source) {
  return source === 'P' || Boolean(firstPartyOrigin(source));
}

function singleArtistTag(raw) {
  const tag = String(raw ?? '').trim();
  if (!tag || /\s/.test(tag)) return null;
  return tag;
}

export function loadArtistFirstPartyWorks(db, artistId) {
  const rows = db.prepare(`
    SELECT DISTINCT ws.work_id, ws.source, ws.source_pid
    FROM crawl_work cw
    JOIN work_source ws ON ws.work_id = cw.work_id
    WHERE cw.artist_id = ?
  `).all(artistId);

  const byWorkId = new Map();
  const bySourcePid = new Map();
  for (const row of rows) {
    if (!isFirstPartySource(row.source)) continue;
    const entry = byWorkId.get(row.work_id) ?? {
      workId: row.work_id,
      source: row.source,
      sourcePid: String(row.source_pid),
      md5s: new Set(),
    };
    byWorkId.set(row.work_id, entry);
    bySourcePid.set(`${row.source}:${row.source_pid}`, entry);
  }
  if (byWorkId.size === 0) {
    return { workCount: 0, byWorkId, bySourcePid, byMd5: new Map(), md5Candidates: [] };
  }

  const workIds = [...byWorkId.keys()];
  const byMd5 = new Map();
  const CHUNK = 500;
  for (let i = 0; i < workIds.length; i += CHUNK) {
    const slice = workIds.slice(i, i + CHUNK);
    const placeholders = slice.map(() => '?').join(',');
    const versions = db.prepare(`
      SELECT work_id, lower(content_key) AS md5
      FROM work_version
      WHERE work_id IN (${placeholders}) AND length(content_key) = 32
    `).all(...slice);
    for (const { work_id: workId, md5 } of versions) {
      if (!md5 || !MD5_RE.test(md5)) continue;
      const entry = byWorkId.get(workId);
      if (!entry) continue;
      entry.md5s.add(md5);
      if (!byMd5.has(md5)) byMd5.set(md5, entry);
    }
  }

  // 每个 work_id 仅取一个去重后的 MD5 候选，确保按 MD5 反查命中的两条必然对应两件独立作品。
  const md5Candidates = [];
  const seenMd5 = new Set();
  const sortedEntries = [...byWorkId.values()].sort((a, b) => b.workId - a.workId);
  for (const entry of sortedEntries) {
    for (const md5 of entry.md5s) {
      if (seenMd5.has(md5)) continue;
      seenMd5.add(md5);
      md5Candidates.push({ workId: entry.workId, source: entry.source, sourcePid: entry.sourcePid, md5 });
      break;
    }
  }

  return { workCount: byWorkId.size, byWorkId, bySourcePid, byMd5, md5Candidates };
}

export function matchFirstPartyWork(site, post, artistWorks) {
  const artistTag = singleArtistTag(post?.artistTag);
  if (!artistTag) return null;

  let matched = null;
  if (post?.originUrl) {
    const pixiv = pixivBacklinkOf({ originUrl: post.originUrl });
    if (pixiv) {
      matched = artistWorks.bySourcePid.get(`P:${pixiv.sourcePid}`) ?? null;
    }
    if (!matched) {
      const fp = firstPartyBacklinkOf({ originUrl: post.originUrl });
      if (fp) {
        matched = (fp.exactPid && artistWorks.bySourcePid.get(`${fp.source}:${fp.exactPid}`))
          || artistWorks.bySourcePid.get(`${fp.source}:${fp.sourcePid}`)
          || null;
      }
    }
  }

  const md5 = typeof post?.contentKey === 'string' ? post.contentKey.trim().toLowerCase() : '';
  if (!matched && MD5_RE.test(md5)) {
    matched = artistWorks.byMd5.get(md5) ?? null;
  }
  if (!matched) return null;

  const postId = String(post.sourcePid ?? '');
  return {
    workId: matched.workId,
    source: matched.source,
    sourcePid: matched.sourcePid,
    md5: MD5_RE.test(md5) ? md5 : null,
    artistTag,
    postId,
    postUrl: postId ? galleryBooruUrl(site, `id:${postId}`) : galleryBooruUrl(site, artistTag),
  };
}

export function evaluateMatches(hits) {
  const tags = new Set();
  const byWork = new Map();
  const seenMd5 = new Set();
  for (const hit of hits) {
    if (!hit?.artistTag) continue;
    tags.add(hit.artistTag);
    if (byWork.has(hit.workId)) continue;
    if (hit.md5 && seenMd5.has(hit.md5)) continue;
    if (hit.md5) seenMd5.add(hit.md5);
    byWork.set(hit.workId, hit);
  }
  if (tags.size > 1) return { status: 'conflict', tags: [...tags], matches: [...byWork.values()] };
  const matches = [...byWork.values()];
  if (tags.size === 1 && matches.length >= 2) {
    return { status: 'confirmed', artistTag: [...tags][0], matches };
  }
  return { status: 'insufficient', tags: [...tags], matches };
}

function commitStrongBinding(identityRepo, artistId, site, artistTag, matches, publish) {
  let bound = false;
  identityRepo.transaction(() => {
    if (identityRepo.listAccounts(artistId).some((a) => a.platform === site)) return;
    if (identityRepo.hasBindingRemoval(artistId, site)) return;
    if (identityRepo.listAccountsByPlatformUid(site, artistTag).length > 0) return;

    const evidence = [
      { kind: 'catalog_tag', tag: artistTag },
      ...matches.slice(0, 5).map((m) => ({
        kind: LOCAL_WORK_EVIDENCE.verified,
        source: m.source,
        workId: m.sourcePid,
        url: m.postUrl,
      })),
    ];
    const result = autoAssociate(identityRepo, {
      artistId,
      platform: site,
      accountUid: artistTag,
      displayName: artistTag,
      evidence,
    });
    if (result?.created) {
      for (const row of identityRepo.listArtistCandidates(artistId)) {
        if (row.platform === site && row.account_uid === artistTag && row.status === 'pending') {
          identityRepo.setCandidateStatus(row.id, 'confirmed');
        }
      }
      bound = true;
    }
  });
  if (bound) publish?.({ kind: 'identity' });
  return bound;
}

export async function discoverBooruByFirstPartyWorks({
  db,
  identityRepo,
  clientFor,
  publish,
  signal,
  yieldBackground = yieldTurn,
  sites = galleryBoorus,
  artistIds = null,
}) {
  const targetSites = sites.filter((site) => galleryBoorus.includes(site));
  if (!targetSites.length) return;

  const listAllArtists = () => (
    artistIds
      ? [...artistIds]
      : db.prepare('SELECT id FROM artist ORDER BY id').all().map((row) => row.id)
  );
  const saveProbe = db.prepare(`
    INSERT OR REPLACE INTO booru_discovery_probe
      (site, artist_id, probe_kind, probe_key, work_id, artist_tag, post_id, probed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const loadProbes = db.prepare(`
    SELECT probe_kind, probe_key, work_id, artist_tag, post_id
    FROM booru_discovery_probe
    WHERE site = ? AND artist_id = ?
  `);

  // 问题：G 与 R34 各自有独立端口队列，原串行 for 循环导致 R34 一直干等 G 全量跑完才启动；
  // 改为按站点 Promise.all 并行发现，互不阻塞。
  await Promise.all(targetSites.map(async (site) => {
    if (signal?.aborted) return;
    if (clientFor.isActive && !clientFor.isActive(site)) return;
    const client = clientFor(site);
    if (!client?.fetchPosts) return;

    const orderedIds = selectedFirst(listAllArtists(), (id) => id, identityRepo.listSelection());
    for (const artistId of orderedIds) {
      await yieldBackground();
      if (signal?.aborted) return;
      if (identityRepo.listAccounts(artistId).some((a) => a.platform === site)) continue;
      if (identityRepo.hasBindingRemoval(artistId, site)) continue;

      const artistWorks = loadArtistFirstPartyWorks(db, artistId);
      if (artistWorks.workCount < 2) continue;

      const priorProbes = loadProbes.all(site, artistId);
      const probedNames = new Set(priorProbes.filter((r) => r.probe_kind === 'name').map((r) => r.probe_key));
      const probedMd5s = new Set(priorProbes.filter((r) => r.probe_kind === 'md5').map((r) => r.probe_key));

      // 阶段 1：按画师本地候选名在 G/R34 拉取全部页（fullCatalog: true），
      // 用帖子 source 一手作品链与 MD5 直接碰撞本地库一手作品，凑齐 2 张独立作品即自动绑定。
      const names = [...new Set(
        identityRepo.listNames(artistId)
          .filter((row) => !row.is_falsified)
          .map((row) => normalizeTag(row.name))
          .filter((tag) => tag && !/\s/.test(tag)),
      )];

      let bound = false;
      for (const name of names) {
        if (signal?.aborted) return;
        if (probedNames.has(name)) continue;
        const result = await client.fetchPosts({ tags: name, fullCatalog: true });
        if (signal?.aborted) return;
        if (!result?.ok) break;

        const hits = [];
        for (const post of result.works ?? []) {
          const hit = matchFirstPartyWork(site, post, artistWorks);
          if (hit) hits.push(hit);
        }
        const verdict = evaluateMatches(hits);
        await enqueueWrite(db, () => {
          saveProbe.run(
            site, artistId, 'name', name, null,
            verdict.status === 'confirmed' ? verdict.artistTag : null,
            verdict.matches[0]?.postId ?? null,
            Date.now(),
          );
        });
        probedNames.add(name);

        if (verdict.status === 'confirmed') {
          bound = await enqueueWrite(db, () => commitStrongBinding(
            identityRepo, artistId, site, verdict.artistTag, verdict.matches, publish,
          ));
          if (bound) break;
        }
      }
      if (bound || signal?.aborted) continue;

      // 阶段 2：按名未命中（如改名或标签拼写不同）时，遍历该画师全部带 MD5 的本地一手作品逐张查 md5:<hash>，
      // 凑齐 2 张命中同一唯一 artist 标签立即停查并绑定；出现不同 artist 标签冲突则阻断自动绑定。
      const md5Hits = [];
      for (const row of priorProbes) {
        if (row.probe_kind !== 'md5' || !row.artist_tag || !row.work_id) continue;
        const entry = artistWorks.byWorkId.get(row.work_id);
        if (!entry) continue;
        md5Hits.push({
          workId: row.work_id,
          source: entry.source,
          sourcePid: entry.sourcePid,
          md5: row.probe_key,
          artistTag: row.artist_tag,
          postId: row.post_id ?? '',
          postUrl: row.post_id ? galleryBooruUrl(site, `id:${row.post_id}`) : galleryBooruUrl(site, row.artist_tag),
        });
      }

      const initialVerdict = evaluateMatches(md5Hits);
      if (initialVerdict.status === 'conflict') continue;
      if (initialVerdict.status === 'confirmed') {
        await enqueueWrite(db, () => commitStrongBinding(
          identityRepo, artistId, site, initialVerdict.artistTag, initialVerdict.matches, publish,
        ));
        continue;
      }

      for (const candidate of artistWorks.md5Candidates) {
        if (signal?.aborted) return;
        if (probedMd5s.has(candidate.md5)) continue;
        const result = await client.fetchPosts({ tags: `md5:${candidate.md5}`, fullCatalog: true });
        if (signal?.aborted) return;
        if (!result?.ok) break;

        const matchedPost = (result.works ?? []).find((post) => (
          typeof post?.contentKey === 'string'
          && post.contentKey.trim().toLowerCase() === candidate.md5
          && singleArtistTag(post.artistTag)
        ));
        const tag = matchedPost ? singleArtistTag(matchedPost.artistTag) : null;
        const postId = matchedPost ? String(matchedPost.sourcePid ?? '') : null;

        await enqueueWrite(db, () => {
          saveProbe.run(site, artistId, 'md5', candidate.md5, candidate.workId, tag, postId, Date.now());
        });
        probedMd5s.add(candidate.md5);

        if (tag) {
          md5Hits.push({
            workId: candidate.workId,
            source: candidate.source,
            sourcePid: candidate.sourcePid,
            md5: candidate.md5,
            artistTag: tag,
            postId: postId ?? '',
            postUrl: postId ? galleryBooruUrl(site, `id:${postId}`) : galleryBooruUrl(site, tag),
          });
          const verdict = evaluateMatches(md5Hits);
          if (verdict.status === 'conflict') break;
          if (verdict.status === 'confirmed') {
            await enqueueWrite(db, () => commitStrongBinding(
              identityRepo, artistId, site, verdict.artistTag, verdict.matches, publish,
            ));
            break;
          }
        }
      }
    }
  }));
}
