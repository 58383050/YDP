// 确认类结论（verdict === 'confirm'）各 kind 的写入逻辑（方案 §3.2）：确认即绑定、账号级继承、
// relink 快照、495 闸门拦截、497 清单封印。kind→写入逻辑的分派点留在 review.js（与 KINDS 权威
// 同文件，不产生第二份 kind 表示）；本文件只承载各 kind 的写入体，由 review.js 注入 repo 调用，
// 不 import review.js（依赖单向）。生效归属写入只经 ownership.js 两口（§3.2），
// 绑定唯一写路径 binding.js#writeBinding（§3.3 登记）。
import crypto from 'node:crypto';
import { badRequest, conflict } from '../errors.js';
import { authorUidField, sourceHref } from './source-links.js';
import { writeBinding } from '../identity/binding.js';
import * as ownership from './ownership.js';

export function sha256Of(value) {
  return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

// 497/G518 当前纠错清单＝append-only 证据流中最后一条 repair_plan（唯一选取点）；
// digest 是批准载荷的绑定值：界面展示它、批准提交它、服务端按它校验，同一事实一个表示。
export function latestRepairPlan(item) {
  const entry = [...item.evidence].reverse().find((e) => e.type === 'repair_plan');
  return entry ? { plan: entry.plan, digest: sha256Of(entry.plan) } : null;
}

// pid 型 kind 的 subject 即 pid；source_link 的 subject 是来源标识，pid 走 payload。
function numericSubjectPid(item) {
  return /^\d+$/.test(item.subjectKey) ? Number(item.subjectKey) : null;
}

// PF-005：明确证据只读事项自身 append-only evidence，不看决策历史或最近一条结论。
// 能证明身份修正的只有来源事实本身：type 只认 source（历史条目可省略 type），且必须携带
// sourceId／authorUid 这类可回查的来源标识；participant_update 等审计元数据不构成证据。
const CORRECTION_EVIDENCE_TYPE = 'source';

function correctionSourceFacts(entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (entry.type !== undefined && entry.type !== CORRECTION_EVIDENCE_TYPE) return null;
  const sourceId = typeof entry.sourceId === 'string' ? entry.sourceId.trim() : '';
  const authorUid = typeof entry.authorUid === 'string' ? entry.authorUid.trim() : '';
  return sourceId === '' && authorUid === '' ? null : { sourceId, authorUid };
}

export function hasExplicitCorrectionEvidence(item) {
  return item.evidence.some((entry) => correctionSourceFacts(entry) !== null);
}

// PF-005 的修正对象是来源账号 P UID 与其 D 标签；两条路径共用这一识别面。
// account_ownership 的 P UID 修正用 p:<id>／u-(p|d)-；artist_label 的 D 标签修正用 u-d-。
// 作品 PID 上的 artist_label 是普通建关联，不属于人工修正，不能误拦。
export function correctionAccount({ kind, subjectKey }) {
  if (kind === 'account_ownership' && /^p:\d+$/.test(subjectKey)) {
    return { platform: 'p', accountUid: subjectKey.slice(2) };
  }
  const match = /^u-([pd])-(.*)$/i.exec(subjectKey);
  if (!match) return null;
  const platform = match[1].toLowerCase();
  if (kind !== 'account_ownership' && !(kind === 'artist_label' && platform === 'd')) return null;
  return { platform, accountUid: match[2] };
}

// 495/G516 闸门唯一口径：只拦「新增可信归属」的 confirm；人工解除/裁决（unlink、dispute、
// 社团指定、source_conflict 裁决关闭）是冲突的合法出口，不拦（G509 解除与替换分开、
// G517 社团指定即裁决、G516 裁决不永久挂起）。闸门覆盖本次写入的全部受影响 pid（482 目标也查）。
function assertNotGated(attributionRepo, ...pids) {
  for (const pid of pids) {
    if (Number.isInteger(pid)) ownership.assertNotConflictPaused(attributionRepo, pid);
  }
}

// 快照机制（各 kind 写入体共用）：before.ownership＝本次写入实际触碰的每个 pid 的 pre-action
// 快照数组（同一 pid 去重，单一表示），支撑撤销恢复完整作用范围（B02）。
function makeSnaps(attributionRepo) {
  const snapshots = new Map();
  return {
    snap: (pid) => {
      if (Number.isInteger(pid) && !snapshots.has(pid)) {
        snapshots.set(pid, ownership.captureOwnershipSnapshot(attributionRepo, pid));
      }
    },
    taken: () => [...snapshots.values()],
  };
}

// 473/481/487：确认主作者（整 PID 范围＝attribution 行本身按 pid 存取）＋参与关联。
// 缺主作者＝缺少实际确认对象：拒绝虚假结项，未知主作者保持待核（B01/G494/G496）。
// payload.page 若有则留痕（原始一页依据可审计，481(2)/487(3)）。
export function confirmWorkOwner({ attributionRepo, identityRepo }, item, payload, requireProof) {
  const { snap, taken } = makeSnaps(attributionRepo);
  const { mainArtistId, participants = [], page } = payload;
  if (!Number.isInteger(mainArtistId)) throw badRequest('missing_main_artist');
  for (const artistId of [mainArtistId, ...participants]) {
    if (artistId !== undefined && artistId !== null && !identityRepo.getArtist(artistId)) {
      throw badRequest('unknown_artist');
    }
  }
  const pid = numericSubjectPid(item);
  assertNotGated(attributionRepo, pid); // 495：闸门拦新增可信归属
  if (requireProof && !authorUidField(item).value
      && !item.evidence.some(entry => correctionSourceFacts(entry)
        || (entry?.type === 'source' && sourceHref(entry)))) {
    throw badRequest('evidence_required');
  }
  snap(pid);
  const before = { ownership: taken(), itemStatus: item.status };
  const effect = ownership.applyOwnerDecision(attributionRepo, {
    pid,
    setMainArtist: mainArtistId ?? undefined,
    addParticipants: [ ...(mainArtistId ? [mainArtistId] : []), ...participants ],
  });
  attributionRepo.setItemStatus(item.id, 'resolved');
  return { before, effect };
}

// 483：action=confirm_artist 建立正确关联并取消错属（新增可信归属，受 495 闸门）；
// action=block 只屏蔽被确认错误的归属、保留待核（status 保持 open），移除不拦（G516 拦「新增」）。
export function confirmArtistLabel({ attributionRepo, identityRepo }, item, payload) {
  const { snap, taken } = makeSnaps(attributionRepo);
  const { action, correctArtistId, wrongArtistId } = payload;
  const correction = correctionAccount(item);
  const pid = numericSubjectPid(item);
  let before;
  let effect;
  if (action === 'confirm_artist') {
    if (!identityRepo.getArtist(correctArtistId)) throw badRequest('unknown_artist');
    if (correction) {
      const { accountUid } = correction;
      const accounts = identityRepo.listAccountsByPlatformUid('d', accountUid)
        .map((account) => ({ id: account.id, artistId: account.artist_id }));
      before = { accounts, itemStatus: item.status };
      const result = writeBinding(identityRepo, {
        artistId: correctArtistId,
        platform: 'd',
        accountUid,
        origin: 'manual',
      });
      effect = { accountId: result.account.id, created: result.created === true };
    } else {
      assertNotGated(attributionRepo, pid);
      snap(pid);
      before = { ownership: taken(), itemStatus: item.status };
      effect = ownership.applyOwnerDecision(attributionRepo, {
        pid,
        setMainArtist: correctArtistId,
        addParticipants: [correctArtistId],
        removeParticipants: wrongArtistId ? [wrongArtistId] : [],
      });
    }
    attributionRepo.setItemStatus(item.id, 'resolved');
  } else if (action === 'block') {
    if (!identityRepo.getArtist(wrongArtistId)) throw badRequest('unknown_artist');
    snap(pid);
    before = { ownership: taken(), itemStatus: item.status };
    const attribution = attributionRepo.getAttribution(pid);
    effect = ownership.applyOwnerDecision(attributionRepo, {
      pid,
      setMainArtist: attribution && attribution.mainArtistId === wrongArtistId ? null : undefined,
      removeParticipants: [wrongArtistId],
    });
    // 483(3)：屏蔽后保留待核——恢复/保持 open，不置 resolved。
    attributionRepo.setItemStatus(item.id, 'open');
  } else {
    throw badRequest('invalid_label_action');
  }
  return { before, effect };
}

// 482/488/486：relink 建新链解除旧链（缺证不猜 PID；闸门覆盖新旧两个受影响目标，B04）；
// unlink 只解除（G509：解除与替换分开，不被冲突闸门阻断）；
// dispute/restore 置 p_link_state 生效值（restore＝恢复可信展示，受闸门；dispute＝撤出可信，不拦）。
export function confirmSourceLink({ attributionRepo }, item, payload) {
  const { snap, taken } = makeSnaps(attributionRepo);
  const { action, yid, pid: currentPid, correctPid } = payload;
  let before;
  let effect;
  if (action === 'relink') {
    if (typeof yid !== 'string' || yid === '') throw badRequest('yid_required');
    if (!Number.isInteger(currentPid)) throw badRequest('missing_pid');
    if (!Number.isInteger(correctPid)) throw badRequest('missing_correct_pid'); // 482(3)：不自动填
    assertNotGated(attributionRepo, currentPid, correctPid);
    snap(currentPid);
    snap(correctPid);
    before = { ownership: taken(), itemStatus: item.status };
    ownership.applyOwnerDecision(attributionRepo, { pid: currentPid, setYid: null }); // 解除旧错链
    effect = ownership.applyOwnerDecision(attributionRepo, { pid: correctPid, setYid: yid });
    attributionRepo.setItemStatus(item.id, 'resolved');
  } else if (action === 'unlink') {
    if (!Number.isInteger(currentPid)) throw badRequest('missing_pid');
    snap(currentPid);
    before = { ownership: taken(), itemStatus: item.status };
    effect = ownership.applyOwnerDecision(attributionRepo, { pid: currentPid, setYid: null });
    attributionRepo.setItemStatus(item.id, 'resolved'); // 488(1)：不以找到正确 PID 为前提
  } else if (action === 'dispute') {
    if (!Number.isInteger(currentPid)) throw badRequest('missing_pid');
    snap(currentPid);
    before = { ownership: taken(), itemStatus: item.status };
    effect = ownership.applyOwnerDecision(attributionRepo, { pid: currentPid, setPLinkState: 'disputed' });
    // 486：争议中保持 open 待核。
  } else if (action === 'restore') {
    if (!Number.isInteger(currentPid)) throw badRequest('missing_pid');
    assertNotGated(attributionRepo, currentPid);
    snap(currentPid);
    before = { ownership: taken(), itemStatus: item.status };
    effect = ownership.applyOwnerDecision(attributionRepo, { pid: currentPid, setPLinkState: 'linked' });
    attributionRepo.setItemStatus(item.id, 'resolved');
  } else {
    throw badRequest('invalid_link_action');
  }
  return { before, effect };
}

// 484/489：确认即绑定（经 writeBinding 唯一写路径，账号级继承由绑定事实本身承载）。
// 缺账号身份＝缺实际确认对象（B01）：400，不写绑定。
export function confirmAccountBinding({ attributionRepo, identityRepo }, item, payload) {
  const { artistId, platform, accountUid, displayName } = payload;
  if (!Number.isInteger(artistId)) throw badRequest('missing_artist');
  if (typeof platform !== 'string' || platform === '' || typeof accountUid !== 'string' || accountUid === '') {
    throw badRequest('missing_account');
  }
  if (!identityRepo.getArtist(artistId)) throw badRequest('unknown_artist');
  const before = {
    accounts: identityRepo.listAccountsByPlatformUid(platform, accountUid).map((a) => ({ id: a.id, artistId: a.artist_id })),
  };
  const result = writeBinding(identityRepo, { artistId, platform, accountUid, displayName, origin: 'manual' });
  const effect = { accountId: result.account.id, created: result.created === true };
  attributionRepo.setItemStatus(item.id, 'resolved');
  return { before, effect };
}

// 496/G517：人工指定唯一归档社团＝争议归属的合法人工裁决，不受 source_conflict 闸门阻断
// （B04）；裁决同时解除同作品 open 的 source_conflict（G516：裁决不永久挂起）。
// 撤销时经 before.conflictsClosed 一并恢复（作用范围完整）。
export function confirmSocietyRuling({ attributionRepo, identityRepo }, item, payload) {
  const { snap, taken } = makeSnaps(attributionRepo);
  const { societyId } = payload;
  if (!Number.isInteger(societyId)) throw badRequest('missing_society');
  if (!identityRepo.getSociety(societyId)) throw badRequest('unknown_society');
  const pid = numericSubjectPid(item);
  snap(pid);
  const openConflicts = attributionRepo
    .listItems({ kind: 'source_conflict', subject: item.subjectKey })
    .filter((c) => c.status === 'open');
  const before = {
    ownership: taken(),
    itemStatus: item.status,
    conflictsClosed: openConflicts.map((c) => ({ id: c.id, status: c.status })),
  };
  const effect = ownership.applyOwnerDecision(attributionRepo, { pid, setArchiveSociety: societyId });
  attributionRepo.setItemStatus(item.id, 'resolved');
  for (const c of openConflicts) attributionRepo.setItemStatus(c.id, 'resolved');
  return { before, effect };
}

// 497(2)/G518：批准＝对用户界面所见具体清单与范围的明确确认（快照+sha256 封印进 payload，
// append-only）；载荷必须携带界面展示的清单摘要，与当前清单不一致＝用户所见已被替换 →
// 显式拒绝（plan_mismatch），不静默按新清单批准。批准动作本身 0 文件操作。
export function confirmFileRepair({ attributionRepo }, item, payload) {
  const current = latestRepairPlan(item);
  if (!current) throw badRequest('plan_not_built');
  if (payload.planDigest !== current.digest) throw conflict('plan_mismatch');
  const before = { itemStatus: item.status };
  const effect = { plan: current.plan, planDigest: current.digest };
  attributionRepo.setItemStatus(item.id, 'resolved');
  return { before, effect };
}
