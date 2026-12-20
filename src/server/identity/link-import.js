import { badRequest, conflict } from '../errors.js';
import { folderConflict, withSplitFolder } from '../library/split-folder.js';
import { toFolderName } from '../library/naming.js';
import { requireArtist } from './account-guard.js';
import { catalogConflict, writeBinding } from './binding.js';
import { initializeStandardName } from './names.js';
import { createSociety, createSocietyOwner, isSocietyOwner } from './societies.js';
import { prepareCreditTransfer } from './split-candidate.js';

export function isCircleCredit(candidate, repo) {
  return candidate.evidence.some(item => item.kind === 'circle_tag')
    || Boolean(repo?.listSocieties({ status: 'confirmed' }).some(row => row.name === candidate.displayName));
}

function separateIdentity() {
  return conflict('社团与个人须分别建档，请为社团单独导入');
}

function importSociety(repo, library, assign, { displayName: name, evidence }, input) {
  const societies = repo.listSocieties({ status: 'confirmed' }).filter(row => row.name === name);
  const local = repo.localArtistsNamed([name]).get(name) ?? [];
  if (societies.length > 1 || local.length > 1) throw conflict('社团存在多个同名归属，请先核对');
  const owner = local[0]?.artist_id;
  if (input.artistId && input.artistId !== owner) throw separateIdentity();
  if (owner && (!isSocietyOwner(repo, owner, name) || repo.countAccounts(owner))) throw separateIdentity();
  const society = societies[0] ?? createSociety(repo, { name, evidence }).society;
  const artistId = owner ?? createSocietyOwner(repo, name);
  const existing = library?.repo.getFolder(artistId);
  if (assign) assign(artistId, input.folderName?.trim() ?? name, []);
  // 批量导入回执只提供本地目录归属和社团 ID，不虚构来源账号。
  return {
    account: { artist_id: artistId, societyId: society.id },
    created: !owner || !societies.length || Boolean(assign && !existing),
  };
}

// 只消费本次站点查询的结果。目标、目录和账号在查证之后的同一事务里重新取值。
export async function importSelected(options, candidate, input) {
  const { repo, library } = options;
  const { platform, accountUid, displayName } = candidate;
  const custom = input.folderName;
  if (custom !== undefined && (typeof custom !== 'string' || !custom.trim())) throw badRequest('请填写目录名');
  const circle = isCircleCredit(candidate, repo);
  const transfer = circle ? null : await prepareCreditTransfer(options, candidate);
  const commit = assign => repo.transaction(() => {
    if (circle) return importSociety(repo, library, assign, candidate, input);
    const rows = repo.listAccountsByPlatformUid(platform, accountUid);
    const prior = rows[0];
    if (rows.length > 1 || prior?.status === 'archived') throw conflict('账号已归档或存在多个归属，请先核对账号');
    if (prior && input.artistId && prior.artist_id !== input.artistId) {
      const limit = catalogConflict(repo, input.artistId, platform, accountUid);
      if (limit) throw limit;
      throw conflict('账号已属于其他画师，请在来源管理中确认归属');
    }
    let artistId = input.artistId ?? prior?.artist_id;
    if (artistId) requireArtist(repo, artistId);
    if (artistId && isSocietyOwner(repo, artistId)) throw separateIdentity();
    const existing = artistId && library?.repo.getFolder(artistId);
    const name = existing?.rel_path || custom?.trim() || (artistId && repo.currentName(artistId)) || displayName || accountUid;
    const folder = toFolderName(name).localName;
    const owner = library?.repo.findFolderByRelPath(folder)?.artist_id;
    if (owner && owner !== artistId) throw folderConflict(folder, owner);
    artistId ??= repo.createArtist({ selected: true });
    if (assign) transfer(assign, artistId, name);
    const result = writeBinding(repo, { ...candidate, artistId, origin: 'manual' });
    initializeStandardName(repo, artistId);
    for (const row of repo.listArtistCandidates(artistId)) {
      if (row.status === 'pending' && row.platform === platform && row.account_uid === accountUid
        && !row.evidence.some(item => item.kind === 'manual_split')) repo.setCandidateStatus(row.id, 'confirmed');
    }
    return result;
  });
  return library ? withSplitFolder(library, commit) : commit();
}
