// 启动画师改名装配：把 R-07 存在性探针与启动改名作业接成一条生产链。
// 本模块只负责装配；名字反查、存在性判定与改名事务分别由各自域提供。
import { httpGet } from '../platform/http-get.js';
import { createAvailability } from '../platform/works/availability.js';
import { createArtistUnavailable } from '../platform/works/artist-unavailable.js';
import { usableControl } from '../identity/artist-existence.js';
import { createArtistExistenceWiring } from './artist-existence-control.js';
import { startArtistRenameAtStartup } from './artist-rename-startup.js';

function sourceOrigin(db) {
  const statement = db.prepare('SELECT target_domain d FROM source_adapter WHERE source = ?');
  return (source) => statement.get(source)?.d ?? null;
}

// 对照候选按画师顺序展开：每个候选画师遍历其全部账号；排除目标本身、同 UID 与同名目标。
// 可用性判定只用 identity 域的 usableControl，不在此另写一套。
function controlCandidates(identityRepo, target, excludeArtistId) {
  const key = String(target?.platform ?? '').toLowerCase();
  if (!key) return [];
  const candidates = [];
  for (const artist of identityRepo.listArtists?.() ?? []) {
    if (artist.id === excludeArtistId) continue;
    const name = identityRepo.currentSourceNames?.(artist.id)?.[key];
    if (target.platform === 'P') {
      for (const account of identityRepo.listAccounts?.(artist.id) ?? []) {
        if (account.platform !== 'P') continue;
        const candidate = { platform: 'P', name, uid: account.account_uid };
        if (usableControl(candidate, target)) candidates.push(candidate);
      }
      continue;
    }
    const candidate = { platform: target.platform, name };
    if (usableControl(candidate, target)) candidates.push(candidate);
  }
  return candidates;
}

export function createStartupArtistRenameWiring({
  db, identityRepo, attributionRepo, library, clientFor, pool, portsReady, auxiliaryEgressOf, publishPanel,
  httpGet: get = httpGet, logger = (line) => console.log(line),
}) {
  const observations = new Map();
  const existence = createArtistExistenceWiring({
    originOf: sourceOrigin(db), auxiliaryEgressOf,
    httpGet: get,
    headers: { cookie: '' },
    observations,
    findControls: (target, excludeArtistId) => controlCandidates(identityRepo, target, excludeArtistId),
    acquireExistencePort: (onlyPort) => pool.acquire(
      { kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0 },
      onlyPort != null ? { onlyPort } : {},
    ),
  });
  // R-07 二态落地：确认缺失 → 该画师已绑定来源的作品行置 unavailable_confirmed（不删字节/记录）。
  const availability = createAvailability(db);
  const markUnavailable = createArtistUnavailable({
    db,
    availability,
    // 归属读面给出该画师作品的 pid／yid（含无本地文件的作品）；选行不按本地目录成员。
    listWorks: (artistId) => attributionRepo.listAttributionsByMainArtist(artistId),
  }).mark;
  return startArtistRenameAtStartup({
    identityRepo,
    library,
    clients: clientFor,
    pool, portsReady, auxiliaryEgressOf,
    publish: publishPanel,
    ...existence,
    markUnavailable,
    observations,
    logger,
  });
}
