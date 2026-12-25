// 画师命名与别名：标准名解析、平台名保留、改名、检索、证伪（541/550/562/563/564/72）。
// 只经 identity/repository.js 写表；本文件不做绑定判定。
import { requireAccount, requireName } from './account-guard.js';
import { nameKeys, defaultArtistSources } from './source-names.js';
import { artistSites } from '../platform/artist-sites.js';
import { galleryBoorus } from '../../shared/gallery-booru.js';

const SECONDARY_GALLERIES = new Set(['Y', 'D', 'S', ...galleryBoorus]);

// 26/72：改名审计的事件种类（唯一出处；写入在 renameArtist，读回在 nameHistory）。
const RENAME_EVENT = 'artist_renamed';

// 562：YWiki 最新画师名第一优先；541/515：缺失时按名称来源序回退（未调序时即 Y>D>P）。
export function resolveStandardName(names = {}, order = defaultArtistSources) {
  for (const key of nameKeys(order)) {
    if (names[key]) return { name: names[key], source: key };
  }
  return { name: null, source: null };
}

export function folderChoice(names, { order = null, classified = null } = {}) {
  const isSecondary = (source) => {
    const upper = source.toUpperCase();
    return classified ? classified.has(upper) : SECONDARY_GALLERIES.has(upper);
  };
  const present = Object.keys(names).map((key) => key.toUpperCase()).filter((key) => key !== 'YWIKI');
  const base = [...new Set([...(order ?? defaultArtistSources), ...artistSites(present)])];
  const ordered = [
    ...base.filter((source) => isSecondary(source)),
    ...base.filter((source) => !isSecondary(source)),
  ];
  return resolveStandardName(names, ordered);
}

export function archiveArtistName(repo, artistId) {
  const order = typeof repo.nameSourceOrder === 'function' ? repo.nameSourceOrder() : null;
  const classified = typeof repo.classifiedSources === 'function' ? repo.classifiedSources() : null;
  return folderChoice(repo.currentSourceNames(artistId), { order, classified }).name ?? repo.currentName(artistId);
}

// 只补展示读值，不重算或写回 current。缺来源记录的历史绑定可从账号显示名补齐。
export function artistDisplayName(repo, artistId, accounts) {
  const current = repo.currentName(artistId);
  if (current?.trim()) return current;
  const names = repo.currentSourceNames(artistId);
  for (const { platform, display_name } of accounts ?? repo.listAccounts(artistId)) {
    if (display_name?.trim()) names[platform.toLowerCase()] ||= display_name;
  }
  return resolveStandardName(names, repo.nameSourceOrder()).name;
}

// R4SR-02：apply / rename 共用的唯一权威重算；读唯一权威 currentSourceNames()。
export function recomputeStandardName(repo, artistId) {
  const standard = resolveStandardName(repo.currentSourceNames(artistId), repo.nameSourceOrder());
  if (standard.name) repo.setCurrentName(artistId, standard.name, standard.source);
  return standard;
}

export function syncBoundName(repo, artistId, platform, preferredId) {
  const accounts = repo.listAccounts(artistId).filter(account => account.platform === platform && account.status !== 'archived');
  const next = accounts.find(account => account.id === preferredId) ?? accounts.findLast(account => account.display_name.trim());
  repo.setSourceName(artistId, platform, next?.display_name ?? null);
  if (platform === 'Y' && !accounts.length) repo.setSourceName(artistId, 'ywiki', null);
  // 没有 Y 来源名时，任一已登记来源的写入都按当前名称序唯一重算。
  // Y 来源存在时，P/D/X 的账号改动不能降级现行 Y 名。
  if (platform === 'Y' || !repo.currentSourceNames(artistId).y) recomputeStandardName(repo, artistId);
}

export function initializeStandardName(repo, artistId) {
  if (repo.currentName(artistId) === null) recomputeStandardName(repo, artistId);
}

// 515：名称来源序变更时，胜出来源因此改变的画师随之换标准名，其余画师的现用名不动。
// 本函数是「哪些画师会换名」的唯一枚举点：批量改名搬盘前先取清单做预检，再落库。
export function nameOrderRenames(repo, previous, next) {
  const renames = [];
  for (const { id } of repo.listArtists()) {
    const names = repo.currentSourceNames(id);
    const standard = resolveStandardName(names, next);
    if (standard.source === resolveStandardName(names, previous).source) continue;
    const before = repo.currentName(id);
    if (!standard.name || standard.name === before) continue;
    renames.push({
      artistId: id,
      standardName: standard.name,
      source: standard.source,
      oldNames: [...new Set(Object.values(names).filter((name) => name && name !== standard.name))],
    });
  }
  return renames;
}

// 返回换名的画师数；枚举与判定复用 nameOrderRenames，不保留第二份名称序规则。
export function applyNameOrder(repo, previous, next) {
  const renames = nameOrderRenames(repo, previous, next);
  for (const rename of renames) {
    repo.setCurrentName(rename.artistId, rename.standardName, rename.source);
  }
  return renames.length;
}

// 541 (3)：各平台名全部作为别名保留且可检索；来源快照 REPLACE 后由单一权威重算定标准名。
export function applyArtistNames(repo, artistId, sources = {}) {
  return repo.transaction(() => {
    const snapshot = {};
    for (const key of nameKeys(repo.nameSourceOrder())) {
      if (sources[key]) snapshot[key] = sources[key];
    }
    repo.setSourceNames(artistId, snapshot);
    return recomputeStandardName(repo, artistId);
  });
}

// 563：改名后旧名转曾用名，仍可检索；不新建画师记录。
// 26/72：改离的旧标准名同时落一条带时间的改名审计（既有 identity_event 表，不新建表、不建第二套历史）——
// 名称历史的时间只来自持久审计，不由前端或展示层补时间。
export function renameArtist(repo, artistId, newName, { source = 'manual' } = {}) {
  return repo.transaction(() => {
    const before = repo.currentName(artistId);
    repo.setCurrentName(artistId, newName, source);
    if (before !== null && before !== newName) {
      repo.addEvent(RENAME_EVENT, `artist:${artistId}`, before);
    }
    return repo.currentName(artistId);
  });
}

// 556：平台账号改名只改显示名与本平台来源名，绑定关系不变；标准名由单一权威重算。
export function renamePlatformAccount(repo, accountId, newName) {
  return repo.transaction(() => {
    const account = requireAccount(repo, accountId);
    const oldName = account.display_name;
    repo.updateAccount(accountId, { displayName: newName });
    if (oldName && oldName !== newName && !repo.listNames(account.artist_id).some((n) => n.name === oldName)) {
      // 556 (2)：用户名改变后旧显示名转为历史别名保留。
      repo.addName({ artistId: account.artist_id, name: oldName, kind: 'former', source: account.platform });
    }
    repo.setSourceName(account.artist_id, account.platform, newName);
    recomputeStandardName(repo, account.artist_id);
    return { account: repo.getAccount(accountId), standardName: repo.currentName(account.artist_id) };
  });
}

// 550：当前名、曾用名与模糊匹配三路检索；只读，不写绑定、不建档。
export function searchArtists(repo, term) {
  const rows = repo.searchArtists(term);
  return rows.map((row) => ({
    artistId: row.id,
    status: row.status,
    name: repo.currentName(row.id),
  }));
}

// 72：单条历史别名标为已证伪；原始来源、别名记录与操作留痕均不删除。
export function falsifyAlias(repo, nameId) {
  return repo.transaction(() => {
    const row = requireName(repo, nameId);
    repo.setAliasFalsified(nameId, true);
    repo.addEvent('alias_falsified', `artist_name:${nameId}`, row.name);
    return repo.getName(nameId);
  });
}

// 72：撤销证伪；不删除原始历史、不合并/拆分画师。
export function restoreAlias(repo, nameId) {
  return repo.transaction(() => {
    const row = requireName(repo, nameId);
    repo.setAliasFalsified(nameId, false);
    repo.addEvent('alias_restored', `artist_name:${nameId}`, row.name);
    return repo.getName(nameId);
  });
}

// 564：悬停显示全部曾用名与其他平台名；曾用名取自别名表，平台名取自绑定表；空值不入结果。
export function hoverNames(repo, artistId, accounts = repo.listAccounts(artistId)) {
  const active = repo.listNames(artistId).filter(n => !n.is_falsified);
  const formerNames = active.filter(n => n.kind === 'former').map(n => n.name);
  const aliases = active.filter(n => n.kind === 'alias').map(n => n.name);
  const order = new Map(repo.nameSourceOrder().map((source, index) => [source.toLowerCase(), index]));
  const platformNames = [];
  for (const account of [...accounts].sort((left, right) =>
    (order.get(left.platform.toLowerCase()) ?? Number.MAX_SAFE_INTEGER)
      - (order.get(right.platform.toLowerCase()) ?? Number.MAX_SAFE_INTEGER))) {
    if (account.display_name && !platformNames.includes(account.display_name)) {
      platformNames.push(account.display_name);
    }
  }
  return { formerNames, aliases: aliases.filter(name => !platformNames.includes(name)), platformNames };
}

// 26/72：名称历史读面（曾用名＋别名），带持久改名时间与证伪状态。
// 时间只来自 identity_event 的改名审计（同一事件行既记「改离的名字」又带 at）；
// 没有改名审计的别名行时间为 null——未知就是未知，不补造。
// 证伪状态只有一处事实（artist_name.is_falsified）：本读面按该列投影，供人工入口选择
// 「证伪 / 撤销证伪」的准确目标；不在别处另存一份。
// 悬停展示不使用本函数（G-CAND-31 限定悬停仅显示已知其他名称，不带时间）。
export function nameHistory(repo, artistId) {
  const renamedAt = new Map();
  for (const event of repo.listEvents(RENAME_EVENT)) {
    if (event.subject !== `artist:${artistId}`) continue;
    if (!renamedAt.has(event.detail)) renamedAt.set(event.detail, event.at);
  }
  return repo
    .listNames(artistId)
    .filter((row) => row.kind !== 'current')
    .map((row) => ({
      id: row.id,
      name: row.name,
      kind: row.kind,
      at: renamedAt.get(row.name) ?? null,
      isFalsified: row.is_falsified === 1,
    }));
}
