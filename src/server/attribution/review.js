// 结论服务门面（方案 §3.1/§3.2）：受理（kind/subject 唯一、SUP-06 去重、498 独立审核、
// 478 集合边界）、结论应用分派（verdict→各 kind 公开面）、撤销、审计、导入导出台账。
// 事项 open/resolved 的 status 列只由本文件与 confirm.js 改；生效归属写入只经 ownership.js 两口（§3.2）。
// 结论/撤销的全部业务写入与决策审计在同一数据库事务内（G513 §3：审计不可部分提交），
// 事务提交成功后才发变更事件。撤销恢复写入前快照覆盖的全部受影响 pid/事项（G513 §2 作用范围完整）。
// 确认类结论写入面拆至 confirm.js（各 kind 写入体：确认即绑定、账号级继承、relink 快照、
// 495 闸门、497 封印）；kind→写入逻辑的分派点留在本文件（与 KINDS 权威同文件，无第二份 kind 表示）。
// 台账导入导出拆至 transfer.js（文件契约两端）；本文件不持有它们的重复表示。
// 跨域调用（§3.3 登记）：attribution/undo.js→identity/binding.js#writeBinding·unbindAccount（绑定唯一写路径）、
// library/repair.js#buildRepairPlan（经组合根注入，本文件不 import library）。
import { badRequest, notFound, conflict } from '../errors.js';
import * as ownership from './ownership.js';
import { sourceHref, authorUidField } from './source-links.js';
import { createTask } from './ai-proposals.js';
import { confirmWorkOwner, confirmArtistLabel, confirmSourceLink, confirmAccountBinding, confirmSocietyRuling, confirmFileRepair, correctionAccount, hasExplicitCorrectionEvidence, latestRepairPlan, sha256Of } from './confirm.js';
import { exportRecords, importRecords } from './transfer.js';
import { createUndo } from './undo.js';

// [选择] S1：review_item.kind 的统一枚举（唯一权威）。八类＝本批受理面实际需要全集；
// 63 负向断言由 tests/unit/attribution/reminder-type-negative.test.js 承载（清单外 0 命中）。
export const KINDS = Object.freeze([
  'work_owner_pending',   // 475/478 待核集合与边界；473/487 结论作用对象
  'work_coop',            // 481 整 PID 确认
  'source_link',          // 498 新来源记录受理；482/488 Y→P 纠错/解除、486 争议位的作用对象
  'artist_label',         // 483
  'account_ownership',    // 484/489
  'source_conflict',      // 495 冲突闸门前提；明确人工裁决才关闭
  'society_tag_conflict', // 496 冲突社团指定
  'file_repair',          // 497 纠错清单
]);
export const VERDICTS = Object.freeze(['confirm', 'reject', 'pause', 'other_note']);

const OPERATOR = 'local'; // 本工程无多用户/鉴权（construction-plan §12），操作者以常量记入 payload。
const nowIso = () => new Date().toISOString();

function requireStringSubject(subjectKey) {
  if (typeof subjectKey !== 'string' || subjectKey.trim() === '') throw badRequest('invalid_subject');
  return subjectKey;
}

export function createReviewServices({ attributionRepo, identityRepo, publish, buildRepairPlan, getLibraryRoot }) {
  // source＝事件来源：'manual'＝人工结论/备注写入（G-CAND-204 静默退出）；'background'＝受理/合入。
  const changed = (source = 'manual') => publish({ kind: 'review', at: nowIso(), source });

  function requireItem(id) {
    if (!Number.isInteger(id) || id <= 0) throw badRequest('invalid_id');
    const item = attributionRepo.getItem(id);
    if (!item) throw notFound('item_not_found');
    return item;
  }

  // ---- 受理（端点 #2）：kind/subject 唯一、SUP-06 去重、478 集合边界、497 清单生成 ----
  function receiveItem({ kind, subjectKey, evidence = [], participants, payload = {} }) {
    if (!KINDS.includes(kind)) throw badRequest('invalid_kind');
    requireStringSubject(subjectKey);
    const existing = attributionRepo.findItem(kind, subjectKey);
    if (existing) {
      // SUP-06：同 subject 已 open→并入参与者不建第二条（UNIQUE(kind,subject_key) 结构防线）。
      // 后续受理携带的证据（如 552 来源事实）逐条并入同一事项（append-only，不覆盖）。
      for (const entry of Array.isArray(evidence) ? evidence : []) {
        attributionRepo.appendEvidence(existing.id, entry);
      }
      if (participants !== undefined) {
        attributionRepo.appendEvidence(existing.id, { type: 'participant_update', participants, at: nowIso() });
      }
      changed('background');
      return { item: attributionRepo.getItem(existing.id), created: false, merged: true };
    }
    if (kind === 'source_conflict') {
      // 495 前提：evidence 必填（冲突来源 ID/原始标签/作者 UID/历史人工结论及出处）。
      if (!Array.isArray(evidence) || evidence.length === 0) throw badRequest('evidence_required');
    }
    if (kind === 'work_owner_pending') {
      // 478：有可信社团归属的作品不因个人主作者未知进入社团归属待核实（受理时判定）。
      // 可信社团归属＝ownership 唯一谓词（与归档目标/画师视图同一判定，open 冲突即不成立）。
      if (ownership.trustedSocietyAttribution(attributionRepo, attributionRepo.getAttribution(Number(subjectKey)))) {
        throw badRequest('trusted_society_attribution');
      }
    }
    if (kind === 'file_repair') {
      // 497(1)：受理时经注入的 buildRepairPlan 生成标准待纠错清单（含预期大小/摘要/冲突风险）。
      if (!Array.isArray(payload.corrections) || payload.corrections.length === 0) {
        throw badRequest('corrections_required');
      }
      const plan = buildRepairPlan({ root: getLibraryRoot(), corrections: payload.corrections });
      evidence = [...evidence, { type: 'repair_plan', plan, at: nowIso() }];
    }
    const item = attributionRepo.createItem({ kind, subjectKey, evidence });
    if (participants !== undefined) {
      attributionRepo.appendEvidence(item.id, { type: 'participant_update', participants, at: nowIso() });
    }
    changed('background');
    return { item: attributionRepo.getItem(item.id), created: true };
  }

  // ---- 结论应用（端点 #4）：verdict→各 kind 的公开面；before 快照支撑真实撤销 ----
  function applyDecision(itemId, { verdict, payload = {}, note }) {
    const item = requireItem(itemId);
    if (!VERDICTS.includes(verdict)) throw badRequest('invalid_verdict');
    // 已结案拒绝为过期提交，保留实际结案决定供工作台撤销。
    if (verdict === 'reject' && item.status === 'resolved') throw conflict('item_resolved');
    const applied = attributionRepo
      .listDecisions(itemId)
      .filter((d) => d.status === 'applied');
    const supersedes = applied.length ? applied[applied.length - 1].id : null;

    if (verdict === 'pause') {
      // 494：留待办并计数（status 保持 open）；无授权副作用（不写归属/绑定）。
      const decision = attributionRepo.addDecision({
        itemId, verdict, payload: { ...payload, operator: OPERATOR }, before: { itemStatus: item.status }, supersedes,
      });
      changed();
      return { decision, item: attributionRepo.getItem(itemId) };
    }

    // confirm/reject/other_note：全部业务写入与决策审计在同一事务（B03：审计写失败→整体回滚，
    // 不留「归属已写入、审计丢失」的部分提交）；事务提交成功后才发变更事件。
    const outcome = attributionRepo.transaction(() => {
      if (verdict === 'other_note') {
        // 485：备注必须有意义文本；不隐式转动作、不标完成（status 保持 open）；
        // 490：备注转 AI 待处理任务（task_text 即备注原文），任务建立经 ai-proposals 唯一入口。
        if (typeof note !== 'string' || note.trim() === '') throw badRequest('invalid_note');
        const before = { note: item.note, taskId: null };
        // 485/491：G512 §4 可审计链的唯一不可删载体是 decision 行——任务原文 T、决定时已可得的
        // AI 建议、证据的结构化引用与实际处理结果都写进 payload；撤销物理删除任务行后仍可回读。
        const aiSuggestion = attributionRepo.latestProposal(itemId)?.proposal ?? null;
        attributionRepo.setItemNote(itemId, note);
        const task = createTask(attributionRepo, { itemId, taskText: note });
        before.taskId = task.id;
        const decision = attributionRepo.addDecision({
          itemId,
          verdict,
          payload: {
            taskId: task.id,
            taskText: note,
            // 本次结论写入后的备注版本：撤销据此判定「是否已被后续写入覆盖」（F-06）。
            noteVersion: attributionRepo.getItem(itemId).noteVersion,
            aiSuggestion,
            evidenceRefs: item.evidence.map((e, index) => ({ type: e.type, index })),
            result: 'task_created',
            operator: OPERATOR,
          },
          before,
          supersedes,
        });
        return { decision, item: attributionRepo.getItem(itemId) };
      }
      const dismissal = verdict === 'reject';
      const { before, effect } = dismissal || item.kind === 'source_conflict'
        ? closeWithoutRepair(item)
        : confirmByKind(item, payload);
      const decision = attributionRepo.addDecision({
        itemId, verdict, payload: { ...(dismissal ? {} : payload), ...effect, operator: OPERATOR }, before, supersedes,
      });
      return { decision, item: attributionRepo.getItem(itemId), ownership: effect.attribution ?? null };
    });
    changed();
    return outcome;
  }

  // 拒绝当前事项，或明确裁决来源冲突已关闭。保留证据，实际归属修复走各自的原记录。
  function closeWithoutRepair(item) {
    attributionRepo.setItemStatus(item.id, 'resolved');
    return { before: { itemStatus: item.status }, effect: {} };
  }

  // 确认时按事项类型调用实际写入面。
  function confirmByKind(item, payload) {
    if (correctionAccount(item)) {
      if (!hasExplicitCorrectionEvidence(item)) throw badRequest('correction_evidence_required');
    }
    const ctx = { attributionRepo, identityRepo };
    switch (item.kind) {
      case 'work_owner_pending':
      case 'work_coop':
        return confirmWorkOwner(ctx, item, payload, item.kind === 'work_owner_pending');
      case 'artist_label':
        return confirmArtistLabel(ctx, item, payload);
      case 'source_link':
        return confirmSourceLink(ctx, item, payload);
      case 'account_ownership':
        return confirmAccountBinding(ctx, item, payload);
      case 'society_tag_conflict':
        return confirmSocietyRuling(ctx, item, payload);
      case 'file_repair':
        return confirmFileRepair(ctx, item, payload);
      default:
        throw badRequest('invalid_kind');
    }
  }

  // 497 执行闭合判定（repairApproval.read 与 undoDecision 共用同一谓词，单一表示）
  function repairExecuted(item, decisionId) {
    return item.evidence.some(
      (e) => e.type === 'repair_execution' && e.decisionId === decisionId && e.applied > 0,
    );
  }

  // ---- 497 批准/执行闭合：reader 只信批准记录，请求体清单不作依据（§9.2-5）----
  const repairApproval = {
    read(decisionId) {
      const decision = attributionRepo.getDecision(decisionId);
      if (!decision) throw notFound('decision_not_found');
      const item = attributionRepo.getItem(decision.itemId);
      const approved = decision.verdict === 'confirm'
        && item !== null && item.kind === 'file_repair'
        && decision.status === 'applied';
      if (!approved) throw conflict('plan_not_approved'); // 未批准/已撤销：真实拒绝
      const { plan, planDigest } = decision.payload;
      if (sha256Of(plan) !== planDigest) throw conflict('plan_changed'); // 封印不符（不 expected）
      if (repairExecuted(item, decisionId)) throw conflict('repair_already_executed'); // 重复执行：真实拒绝
      return { decisionId, plan };
    },
    // 成败回执均关联原 decisionId 追加进 review_item.evidence（append-only），不伪报成功。
    recordExecution(decisionId, receipt) {
      const decision = attributionRepo.getDecision(decisionId);
      if (!decision) throw notFound('decision_not_found');
      attributionRepo.appendEvidence(decision.itemId, {
        type: 'repair_execution', decisionId, ...receipt, at: nowIso(),
      });
      changed();
    },
  };

  // ---- 端点 #1/#3/#8/#9 ----
  function listView({ status, kind, subject } = {}) {
    const items = attributionRepo.listItems({ status, kind, subject });
    return {
      items: items.map((item) => ({
        // 493（G-CAND-514 §3）：Y/P 来源链接 href 与作者 UID 字段＝读时派生（source-links.js 唯一实现），
        // 不改 append-only 存储形状；仅本读面携带，export/import 台账保持原始 evidence。
        item: {
          ...item,
          evidence: item.evidence.map((e) => (e.type === 'source' ? { ...e, href: sourceHref(e) } : e)),
          // 497/G518：当前纠错清单与摘要随读面派生（唯一选取点）；界面只渲染，不重算。
          repairPlan: latestRepairPlan(item),
        },
        identityAccount: correctionAccount(item),
        authorUid: authorUidField(item),
        latestDecision: attributionRepo.latestDecision(item.id),
        ai: attributionRepo.latestProposal(item.id),
      })),
      counts: attributionRepo.countItems(),
    };
  }

  // 492/493：备注保存＝可追溯写入（前值留存＋审计），撤销入口＝undoNoteEdit。
  // 与当前值相同的重复提交如实返回 changed=false（不伪造一条可撤销的无变化写入）。
  function editNote(itemId, note) {
    requireItem(itemId);
    if (typeof note !== 'string') throw badRequest('invalid_note');
    const result = attributionRepo.setItemNoteAudited({ itemId, note, operator: OPERATOR, at: nowIso() });
    if (result.changed) changed();
    return { item: result.item, changed: result.changed };
  }

  // 492/493/F-06：撤销最近一次备注保存（恢复前值、追加审计）；被后续权威写入覆盖时 409 note_changed，
  // 无可撤销编辑时 409 not_undoable——两者都由调用方给出真实反馈（不静默成功）。
  function undoNoteEdit(itemId) {
    if (!Number.isInteger(itemId) || itemId <= 0) throw badRequest('invalid_id');
    const result = attributionRepo.undoNoteEdit({ itemId, operator: OPERATOR, at: nowIso() });
    if (!result.item) throw notFound('item_not_found');
    if (!result.restored) throw conflict(result.reason);
    changed();
    return { restored: true, item: result.item };
  }

  // 542/484 生效归属读面（唯一派生实现＝ownership.effectiveOwnership）：只读，不回写任何行。
  function ownershipOf(pid) {
    if (!Number.isInteger(pid) || pid <= 0) throw badRequest('invalid_pid');
    return ownership.effectiveOwnership(attributionRepo, identityRepo, pid);
  }

  const undo = createUndo({
    attributionRepo,
    identityRepo,
    requireItem,
    repairExecuted,
    changed,
    operator: OPERATOR,
  });

  return {
    receiveItem,
    applyDecision,
    undoDecision: undo.undoDecision,
    repairApproval,
    listView,
    editNote,
    undoNoteEdit,
    ownershipOf,
    sourceHref,
    assignSplitOwner({ pid, yid, group }, artistId) {
      const owner = pid ? attributionRepo.getAttribution(pid) : yid && attributionRepo.getAttributionByYid(yid);
      if (!owner) return;
      ownership.assertNotConflictPaused(attributionRepo, owner.pid);
      ownership.applyOwnerDecision(attributionRepo, {
        pid: owner.pid, setMainArtist: artistId, addParticipants: group == null ? [] : [group],
      });
    },
    exportRecords: () => exportRecords(attributionRepo),
    importRecords: (file) => importRecords({ attributionRepo, kinds: KINDS, changed: () => changed('background'), nowIso }, file),
  };
}
