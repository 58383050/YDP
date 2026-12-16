// 社团语义唯一定义点（方案 §3.1）：建档（证据门）、两类关系生命周期、混排读面（474）。
// 表写经 identity/repository.js（identity 域表唯一写者纪律不变）；本文件不做绑定判定，
// 不授予合并/拆分画师权限（472(4)：单项线索不自动视为同一身份或成员资格）。
import { badRequest } from '../errors.js';

// 472(2)：五类单项线索（同名、同别名、相似头像、同标签、署名、同账号出现）只是证据素材，
// 不构成自动建档/自动关联路径。站点明确给出的社团标签类型只证明社团身份，不证明成员资格。
export const RELATION_KINDS = Object.freeze(['verified_member', 'collaboration']); // 477(1)：仅两类

const SITE_CIRCLE = 'site_circle';
const workKey = ({ source, sourcePid }) => source + ':' + sourcePid;

// 同名的有效名称与目录必须指向同一位本地画师，不能拿社团主键操作画师。
function localArtistId(matches) {
  return matches?.length === 1 ? matches[0].artist_id : null;
}

// 与展示用的最高优先级标签分开。证据使用站点作品号，备份导入重排本地 ID 后仍有效。
function recordSiteCircles(repo, record) {
  const { tags, tagTypes } = record;
  if (!tagTypes) return;
  for (const name of tags) {
    if (tagTypes[name] !== 'circle' || !name.trim()) continue;
    if (localArtistId(repo.localArtistsNamed([name]).get(name)) === null) continue;
    const key = workKey(record);
    if (repo.hasEvent(SITE_CIRCLE, name, key)) continue;
    if (!repo.listSocieties({ status: 'confirmed' }).some(s => s.name === name)) {
      createSociety(repo, { name, evidence: [{ kind: SITE_CIRCLE, key }] });
    }
    repo.addEvent(SITE_CIRCLE, name, key);
  }
}

export function siteWorksOfSociety(repo, societyId) {
  const society = repo.getSociety(societyId);
  const keys = new Set(society && appearsInPanel(society)
    ? repo.listEvents(SITE_CIRCLE).filter(e => e.subject === society.name).map(e => e.detail)
    : []);
  return sources => sources.some(source => keys.has(workKey(source)));
}

function requireEvidence(evidence) {
  if (!Array.isArray(evidence) || evidence.length === 0) throw badRequest('no_evidence'); // 472(3)
  return evidence;
}

// 组合根装配入口（与 createLibraryServices 同型）：repo 绑定一次，main.js 只注入 repo。
export function createSocietyServices(repo) {
  return {
    onTags: record => recordSiteCircles(repo, record),
    createSociety: (input) => createSociety(repo, input),
    addSocietyAccount: (input) => addSocietyAccount(repo, input),
    createRelation: (societyId, input) => createRelation(repo, societyId, input),
    listForPanel: () => listForPanel(repo),
  };
}

// 472：有真实可靠证据时建立独立社团身份；证据齐备且已命名→confirmed，仅有证据未命名→
// pending_evidence（证据不足保留未确认，不编造名称）。成员画师保持独立身份与账号（不写任何 account 行）。
export function createSociety(repo, { name, sourceUrl, evidence }) {
  requireEvidence(evidence);
  if (name !== undefined && name !== null && (typeof name !== 'string' || name.trim() === '')) {
    throw badRequest('invalid_name');
  }
  return repo.transaction(() => {
    const society = repo.createSociety({
      name: name ?? null,
      sourceUrl: typeof sourceUrl === 'string' && sourceUrl !== '' ? sourceUrl : null,
      evidence,
      status: name ? 'confirmed' : 'pending_evidence',
    });
    return { society };
  });
}

// 472 plan(1)：社团合法账号登记（UNIQUE(society_id, platform, account_uid)）。
export function addSocietyAccount(repo, { societyId, platform, accountUid }) {
  const society = repo.getSociety(societyId);
  if (!society) throw badRequest('unknown_society');
  if (typeof platform !== 'string' || platform === '' || typeof accountUid !== 'string' || accountUid === '') {
    throw badRequest('invalid_society_account');
  }
  return { account: repo.addSocietyAccount({ societyId, platform, accountUid }) };
}

// 476/477：关系生命周期。join 建新行；leave 置 ended（退出时间未知保持 NULL，不补造——
// ended_at 不再承担有效状态语义，有效状态只看 status）；rejoin 再建新行。行不可变（除退出标记）。
export function createRelation(repo, societyId, { artistId, kind, action = 'join', evidence, at }) {
  if (!repo.getSociety(societyId)) throw badRequest('unknown_society');
  if (!repo.getArtist(artistId)) throw badRequest('unknown_artist'); // 472(3)：不编造关系
  if (!RELATION_KINDS.includes(kind)) throw badRequest('invalid_kind'); // 477(1)：无第三、第四类
  requireEvidence(evidence);
  const startedAt = typeof at === 'string' && at !== '' ? at : null;
  return repo.transaction(() => {
    if (action === 'join' || action === 'rejoin') {
      const relation = repo.addSocietyRelation({ societyId, artistId, kind, evidence, startedAt });
      return { relation, history: repo.listSocietyRelations({ societyId, artistId }) };
    }
    if (action === 'leave') {
      const active = repo
        .listSocietyRelations({ societyId, artistId })
        .find((r) => r.status === 'active');
      if (!active) throw badRequest('no_active_relation');
      // 476/477：退出证据 append 进同一关系行（append-only：加入证据一条不删）；relation_exit 标记
      // 使「有证据的退出事实」与加入证据在同一行内可区分，退出时间未知时 at 如实为 null（不补造）。
      // ended_at 已知则同置、未知保持 NULL（不补造日期）。
      const exitEvidence = [...active.evidence, { type: 'relation_exit', at: startedAt, evidence }];
      repo.setRelationEnded(active.id, startedAt, exitEvidence);
      return { relation: repo.getSocietyRelation(active.id), history: repo.listSocietyRelations({ societyId, artistId }) };
    }
    throw badRequest('invalid_action');
  });
}

// 474 独立身份可供归属查询。侧栏仅为现有本地画师补充社团标识。
export function appearsInPanel(society) {
  return society.status === 'confirmed';
}

export function listForPanel(repo) {
  const rows = [];
  const societies = repo.listSocieties().filter(appearsInPanel);
  if (!societies.length) return rows;
  const matches = repo.localArtistsNamed(societies.map(society => society.name));
  for (const society of societies) {
    const artistId = localArtistId(matches.get(society.name));
    if (artistId === null) continue;
    rows.push({ artistId, id: society.id, type: 'society', name: society.name, sourceUrl: society.sourceUrl });
  }
  return rows;
}

// 476(2)/477(2)：关系历史读取。曾经成员＝verified_member 且 status='ended'（历史状态，非第三类）；
// 当前成员＝verified_member 且 status='active'（不得把过去成员当当前成员）。
export function membershipOf(repo, societyId, artistId) {
  const relations = repo.listSocietyRelations({ societyId, artistId });
  const verified = relations.filter((r) => r.kind === 'verified_member');
  return {
    currentMember: verified.some((r) => r.status === 'active'),
    formerMember: verified.some((r) => r.status === 'ended'),
    history: relations,
  };
}
